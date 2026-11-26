# Company Product Adoption

**Status:** Implemented  
**Date:** 2026-11-17  
**Scope:** Organization shared catalog vs. company adoption vs. company inventory.

---

## 1. The three concepts

Invenos deliberately keeps these separate. Conflating them is what produced the original defect.

| Concept | Table | Owner | Contains |
| --- | --- | --- | --- |
| Organization product catalog | `products` | Organization | Name, SKU/barcode, category, units, purchase config, organization default prices |
| Company product adoption | `company_products` | Company | Whether this company uses the product, and whether it is active |
| Company inventory | `company_product_stock` | Company | Stock quantity, average/last cost, uncosted qty, stock status |

**Shared catalog ≠ automatically adopted product ≠ available stock.**

A product existing in `products` means it is available to the organization. It does not mean any company has adopted it, and it never implies physical stock.

---

## 2. Organization product ownership

`products.organization_id` is the single ownership boundary. Products are defined once per organization and shared by every company in that organization. Adoption never copies the product row.

`Product` also carries compatibility stock columns (`stock_quantity`, `status`, `average_cost`, …). These mirror the active company's `company_product_stock` row and are not the operational source of truth; see `docs/architecture/m4-e-company-stock-isolation.md`.

### 2a. Edit scope (implemented 2026-11-26)

The shared product definition is now read-only from a company screen. What each surface may write:

| Field | Company inventory edit | Organization catalog edit |
| --- | --- | --- |
| Name, SKU, barcode, category, base unit, packaging | **rejected** (stripped server-side) | allowed |
| Selling price | written to `company_selling_unit_prices` for **that company** | written to the shared `selling_units.sale_price` |
| Stock, cost, status | company stock row | not applicable (catalog has no stock) |

`ProductService::update()` takes a `$context` argument (`company` | `organization`, default `organization`). In company context it routes price changes through `CompanySellingPriceService::setOverride()` and never touches `selling_units.sale_price`.

This closes the defect where editing a price in one company changed it for every company. Covered by `tests/Feature/Company/CompanyPriceIsolationTest.php`.

> **Planned direction:** products are intended to become company-owned (`products.company_id`) with the organization catalog becoming clone-on-import templates. The context split above is the first step toward that and remains correct under it. See `~/.commandcode/plans/company-owned-products.md`.

---

## 3. Adoption lifecycle

```
not adopted ──import──▶ adopted + active ──deactivate──▶ adopted + inactive
     ▲                        │                              │
     └──────── (not supported)─┴──────────activate──────────┘
```

| State | Inventory list | POS / purchasing / clinic | Import picker |
| --- | --- | --- | --- |
| Not adopted | hidden | hidden | selectable |
| Adopted + active | shown | shown | marked "In inventory" |
| Adopted + inactive | shown with an inactive badge (and always when it still has stock) | hidden | marked "Inactive" |

Deactivation is not removal. The `company_products` row and the `company_product_stock` row are both retained, so stock, purchase history, sales history, returns and inventory movements remain intact.

This milestone intentionally supports **import** and **activation/deactivation** only. There is no general "remove from this company" operation, because removing an association with existing stock or history would orphan it.

---

## 4. What creates adoption

Exactly one path creates adoption automatically:

**Creating a product while operating inside a company** adds it to *that company's* inventory only (`Product::created` → `CompanyProductAvailabilityService::setActive`).

Nothing else adopts:

- Company creation does **not** provision the organization catalog. New companies start with zero adopted products.
- Organization catalog creation (Workspace) does **not** adopt the product into any company.
- Seeding and historical backfill do not run for new companies.

The legacy `CompanyProductProvisioningService` is retained solely as a one-time historical backfill (`company-products:backfill`, and the `2026_11_10_000002` migration). It must not be called for new companies.

---

## 4a. Ways a company gains a product

| Entry point | Route | Effect |
| --- | --- | --- |
| Import from catalog | `GET /inventory/catalog` | Adopt existing organization products |
| Import from file | `GET /inventory/import` | Create new products from a spreadsheet |
| Manual creation | `GET /inventory/add` | One product via the full form |

Catalog adoption is only one of the two import entry points; the spreadsheet workflow is documented in `product-import-export.md`.

---

## 5. Import API

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/inventory/catalog` | GET | Paginated organization catalog for the picker |
| `/inventory/catalog` | POST | Adopt one or more products |

Both live under `inventory` (requires `inventory.view`); the POST additionally requires `products.edit`.

### Listing

`GET /inventory/catalog?search=&category_id=&per_page=&page=`

- Searches name, SKU and barcode server-side.
- Paginates server-side (`10|25|50|100`), so the browser never loads the whole catalog.
- Returns every non-archived organization product, each annotated with `availability_is_active`:
  - `null` → not adopted by this company
  - `true` / `false` → adopted, active or inactive

### Import

`POST /inventory/catalog` with `product_ids: int[]`

The service (`CompanyProductAvailabilityService::adoptMany`) resolves the company server-side from `CompanyContext`, then:

1. Deduplicates the submitted ids.
2. Validates every id belongs to the company's organization (archived and foreign ids are rejected with a `product_ids` validation error).
3. Computes which ids are already adopted.
4. Inserts only the missing rows with `insertOrIgnore`.
5. Returns `{ added, already }`.

Existing associations are **never** modified — activation state, company-specific prices and stock are untouched. Submitting the same request twice is a no-op that reports `added: 0`.

No stock row, purchase record, inventory movement or opening balance is created by an import.

---

## 6. Inventory listing

`GET /inventory` returns only products adopted by the active company.

Implementation: `InventoryService::search` left-joins `company_products` for the active company and applies `CompanyProductAvailabilityService::whereAvailability`. Because the join is company-scoped, an unadopted product leaves a null availability row.

`whereAvailability` semantics:

- `active` (default) — adopted and active, **plus** inactive products that still hold stock.
- `inactive` — adopted and inactive.
- `all` — all adopted products (`whereNotNull(company_availability.id)`).

The `all` case is the important one: it means "all *adopted*", not "all catalog products".

Search, category, stock status, archived and availability filters all run on this company-scoped dataset, and pagination totals follow it.

---

## 7. Counts, dashboard and reports

The following are company-adoption-aware (`applyAvailabilityScope($query, 'all')`):

- `InventoryService::getOverview` — `total_products`, `in_stock`, `low_stock`, `out_of_stock`, `total_value`
- `InventoryService::getLowStock`
- `InventoryService::getValuation`
- `InventoryReportService::lowStock`, `valuation`, `scopedProducts`
- `DashboardReportService` `low_stock_items`

An empty company therefore reports zero products, zero low stock and Rs 0 stock value. Historical reports that read transactions or sale items are unchanged.

---

## 8. Pricing

- `products`/`selling_units` hold the organization default price.
- `company_selling_unit_prices` holds per-company overrides.
- Importing a product makes the organization default price available through the existing `CompanySellingPriceService`; no company price row is created.
- An existing association's override is never copied from another company or overwritten by an import.

---

## 9. Company isolation

- `company_products` and `company_product_stock` are scoped by `BelongsToCompany`, so reads are filtered by the active company.
- `adoptMany` takes the company from `CompanyContext`, never from the request, and rejects foreign-organization product ids.
- Switching companies re-renders the inventory and picker from scratch, so adoption, stock and pricing refresh.
- Product definitions remain shared; only adoption and stock are company-specific.

---

## 10. Historical records

Sales, purchases, returns and inventory movements reference products directly and are never filtered by current adoption. Deactivating or not adopting a product does not affect historical documents, and archived products remain readable through the surfaces that opt in with `withArchived()`.

---

## 11. Rollout

Existing companies are untouched: their `company_products` rows and stock remain as they are. Only *future* companies start empty and only *future* organization products are left unadopted. No destructive migration is required.

The `2026_11_10_000002_backfill_company_products` migration reflects the old policy and is intentionally left as-is for databases that already ran it; do not reuse it for onboarding.
