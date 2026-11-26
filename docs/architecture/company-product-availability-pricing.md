# Invenos — Company Product Availability & Pricing Architecture

**Status:** Phase 1 company product availability and Phase 2 company selling prices are implemented. Company pricing overrides are live; no additional pricing features are implied by this document.  
**Date:** 2026-11-10  
**Scope:** Organization-shared product catalog, company product availability, company-specific selling prices, company inventory, transaction pricing, provisioning, authorization, UX, migration, and test strategy.  
**Primary evidence:** Current Laravel/Inertia/React repository, schema migrations, `ProductService`, `InventoryService`, `CompanyStockService`, `SaleService`, `PurchaseService`, `ReturnService`, report services, Workspace catalog controller, product UI, and existing tests.

> This document distinguishes **Existing implementation**, **Proposed architecture**, and **Unresolved decision**. Implemented behavior is documented in `company-product-availability-implementation.md` and `company-selling-price-implementation.md`.

---

## 1. Executive Summary

Invenos currently implements **Model A: organization-shared product catalog + company-owned inventory**, with organization-wide selling prices.

The recommended next model is **Model C: shared catalog + company availability + optional company selling-price overrides**, implemented with a separate availability table and a separate company-price override table.

Recommended shape:

```text
Organization
  products                     shared definitions
  selling_units                shared unit definitions and default prices
  product_packaging            shared packaging definitions

Company
  company_products             which organization products this company uses
  company_selling_unit_prices  optional company overrides for selling-unit prices
  company_product_stock        quantity, status, average/last cost
  inventory_transactions       company stock movements
  sales / purchases / returns  company transactions with price snapshots
```

The key principle:

- **Product identity and definition stay organization-owned.**
- **Availability and optional selling-price overrides are company-owned.**
- **Stock, cost, and movements remain company-owned.**
- **Historical transaction amounts remain snapshots and are never recalculated from current catalog or company prices.**

Recommended activation default: **hybrid, preserving current behavior**:

- Existing companies receive every currently visible, non-archived organization product as active.
- New companies receive all non-archived organization products as active by default initially.
- Companies can then deactivate products and bulk-manage availability.
- New products should default to active for all companies in the organization to preserve current visibility; an organization-level “publish to selected companies” policy can be added later as an explicit product decision.

The largest design risk is not the new tables. It is **enforcing availability and pricing consistently across POS, purchases, clinic, inventory, returns, reports, barcode search, and server-side sale validation** without filtering historical records or breaking existing transaction snapshots.

---

## 2. Existing Architecture

### 2.1 Ownership today

| Data | Existing owner | Evidence |
|---|---|---|
| Product identity/name/SKU/barcode/type | Organization | `products.organization_id`; `Product` uses `BelongsToOrganization` |
| Product category | Organization | `product_categories.organization_id`; `Category` uses `BelongsToOrganization` |
| Packaging | Product / organization | `product_packaging.product_id` |
| Selling units | Product / organization | `selling_units.product_id`; no company column |
| Default selling price | Organization product | `selling_units.sale_price` |
| Stock quantity/status | Company | `company_product_stock` |
| Average/last purchase cost | Company | `company_product_stock.average_cost`, `last_purchase_cost`; product scalar mirror |
| Inventory movements | Company | `inventory_transactions.company_id` |
| Sales, purchases, returns | Company | `company_id` on operational roots |
| Sale/purchase line pricing | Company transaction snapshot | `sale_items.unit_price`, `purchase_bill_items.unit_cost` |

### 2.2 Current product readers

The current product definition is read through:

- `ProductService::search()` — organization product query with active-company stock overlay.
- `ProductService::searchCatalog()` — organization product query without company stock.
- `ProductService::get()` — organization product detail with company stock overlay when a company exists.
- `ProductService::allCategories()` — organization categories.
- `ProductService::generateSku()` — organization-scoped SKU generation.
- `ProductService::create()` / `update()` — shared definition writes.
- `OrganizationCatalogController` — Workspace organization catalog.
- `ProductController` — Company ERP product screens.

Current consumers include:

| Consumer | Product source / pricing source |
|---|---|
| Company Product List | `InventoryController@index`, `InventoryService::search()` + company stock |
| Company Product Details | `ProductService::get()` + company stock + company history |
| Workspace Catalog | `OrganizationCatalogController`, `ProductService::searchCatalog()` |
| POS product picker | `SaleController@create`, `ProductService::search()` |
| POS cart price | `selling_units.sale_price` via product payload; client can override |
| Sale creation | Client-supplied `items.*.unit_price`; `SaleService` only rejects negative prices |
| Purchase product picker | `PurchaseController@create`, `ProductService::search()` |
| Purchase creation | Client-supplied `unit_cost`; `PurchaseService` rejects negative costs |
| Clinic medication picker | `ClinicController` uses `ProductService::search()` |
| Inventory adjustment | `InventoryService`; product organization scope |
| Sale returns | Original sale line / product; historical price snapshots |
| Purchase returns | Original purchase line / product; company cost |
| Inventory reports | `InventoryReportService`, product organization scope + company stock overlay |
| Dashboard | `DashboardReportService` company stock low-stock count |
| Product exports | `ReportController` stock exports via `InventoryReportService`; no product import/export found |
| Product export/import | No product import implementation found |
| Barcode/SKU search | Frontend POS product filter; organization product query |
| Recycle Bin | `RecycleBinController`; organization product scope |
| Lifecycle | `RecordLifecycleService` / `ProductPolicy` |

### 2.3 Current POS price behavior

`resources/js/Pages/pos/SaleBill.tsx`:

- maps `selling_units` from the server (`~lines 175-195`);
- initializes cart price from the selected selling unit (`~lines 290-300`);
- supports a manual `priceOverrides` map (`~line 227`);
- sends `unit_price` and `total` in the sale request (`~line 677`).

`SaleService::create()` (`app/Domains/Sales/Services/SaleService.php`):

- rejects a negative unit price (`~line 99`);
- trusts the request price and total for subtotal/grand total (`~lines 104-105, 186-188`);
- does not resolve or validate against `selling_units.sale_price`.

This is important for company-specific pricing: **the server currently does not enforce the catalog price**. The future design must decide whether company-effective price is authoritative or whether POS price overrides remain a permitted exception. Historical sale items already store `unit_price` and `cost_price`, so historical snapshots are available.

### 2.4 Current purchase price behavior

`PurchaseService::create()`:

- uses the supplier and product through organization/company guards;
- accepts `unit_cost` from the request;
- calculates base-unit cost and weighted average cost;
- writes `purchase_bill_items.unit_cost` and company stock cost fields.

Company purchase cost is already independent of organization selling prices.

---

## 3. Repository Findings

### 3.1 Product schema

- `products`: organization-owned definition; fields include `organization_id`, `name`, `sku`, `barcode`, `category_id`, `product_type`, `base_unit_id`, `low_stock_threshold`, and compatibility stock/cost/status mirror fields.
- `product_categories`: organization-owned reference.
- `product_units`: global unit registry.
- `product_packaging`: product-owned packaging definition.
- `selling_units`: product-owned unit list with `sale_price`, `sku`, `barcode`, default flag, and optional product-unit/packaging references.
- `company_product_stock`: company-owned stock/cost/status keyed uniquely by `(company_id, product_id)`.
- `inventory_transactions`: company-owned movement ledger.
- `sale_items` / `purchase_bill_items`: company transaction children with price/cost snapshots.
- No `company_products` table exists.
- No company-specific selling-price table exists.
- No company-specific product availability column exists on stock rows.

### 3.2 Provisioning facts

- Company creation currently creates a company and memberships only. It does not create products or stock rows.
- New company visibility comes from the organization-scoped product query, not provisioning.
- `ProductService::create()` creates a company stock row only when an active company context exists; organization catalog creation uses no company context and therefore initializes no stock.
- `ProductService::search()` overlays `company_product_stock`; a missing row reads as zero stock.
- `CompanyStockService` is the bridge for company stock and cost. `overlay()`/`overlayMany()` fall back to zero for missing rows.

### 3.3 Query patterns

Important direct product reads:

- `ProductService::search()` / `searchCatalog()` / `get()`.
- `InventoryService::search()`, `getOverview()`, `getLowStock()`, `getValuation()`.
- `InventoryReportService` stock report, stock summary, ledger, valuation.
- `ProductReportService::timeline()`.
- `DashboardReportService` low-stock count.
- `SaleService` / `PurchaseService` / `ReturnService` product validation.
- `ClinicController` medication picker.
- `RecycleBinController` product recycle bin.
- `ReportController` stock exports.
- `OrganizationCatalogController` Workspace catalog.

Direct product writes:

- `ProductService::create()` / `update()` / `delete()` / `restore()`.
- `ProductController` and `OrganizationCatalogController` lifecycle actions.
- `InventoryService::applyMovement()` through stock hydration.
- Purchase/sale cost and stock updates.
- `OperationalOwnershipBackfill` and reset commands.

The architecture must avoid adding an activation filter to every `Product::` query. Historical transaction and reporting paths need to remain able to resolve inactive products.

---

## 4. Product Ownership Model

### 4.1 Existing and proposed boundaries

| Concern | Ownership | Current | Proposed |
|---|---|---|---|
| Product identity | Organization | Yes | Yes |
| Name, SKU, barcode, category, base unit | Organization | Yes | Yes |
| Packaging definition | Organization product | Yes | Yes |
| Selling-unit definition | Organization product | Yes | Yes |
| Default selling price | Organization product | Yes | Yes |
| Company availability | Company | Missing | `company_products` |
| Company selling-price override | Company | Missing | `company_selling_unit_prices` |
| Stock quantity/status | Company | Yes | Yes |
| Average/last purchase cost | Company | Yes | Yes |
| Inventory movements | Company | Yes | Yes |
| Sale/purchase/return pricing | Company transaction | Yes | Yes |

### 4.2 Why availability should be separate from stock

A stock row means “this company has a balance/cost record,” not necessarily “this company sells the product.” A company can have:

- zero stock and an active product;
- stock and an inactive product;
- stock with no company price override;
- a company price override and zero stock.

Therefore availability cannot be inferred from `company_product_stock` existence. It needs an explicit company-product association or a clearly documented exception model.

### 4.3 Why pricing should be separate from stock and catalog

Selling price is not inventory cost and is not stock state. It belongs to the sellable unit, but company-specific prices must not mutate the organization-owned `selling_units` row. A separate company price table preserves organization defaults and allows fallback.

---

## 5. Proposed Company-Product Association

### 5.1 Recommended schema shape

```text
company_products
  id
  company_id          FK companies, cascade delete
  product_id          FK products, cascade delete
  is_active           boolean, default true
  activated_at        timestamp nullable
  deactivated_at      timestamp nullable
  created_by          user id nullable
  updated_by          user id nullable
  timestamps

  unique (company_id, product_id)
  index (company_id, is_active)
  index (product_id)
```

### 5.2 Why this shape

- `company_id + product_id` is the natural availability identity.
- `is_active` distinguishes enabled/disabled without losing the relationship.
- `activated_at` / `deactivated_at` provide lightweight lifecycle history.
- `created_by` / `updated_by` support auditability.
- A row remains when a product is deactivated, preserving company price overrides, stock, and future reactivation.
- A separate row per company/product avoids overloading `company_product_stock`, which represents inventory state.
- A unique key prevents duplicate availability rows.

### 5.3 Explicit rows versus exception rows

Two viable designs:

**Explicit rows:** one row for every company/product combination.
- Clear queries and status.
- Requires N×M backfill (companies × products).
- New company/product provisioning must create rows.

**Exception rows:** only store disabled products; absence means active.
- Smaller backfill and fewer rows.
- Availability is implicit and easy to misread.
- New products are automatically active for all companies, making activation control weak.
- Harder to distinguish “never configured” from “intentionally active.”

**Recommendation:** explicit `company_products` rows. The added storage and provisioning cost is acceptable for a multi-company ERP, and explicit rows make availability auditable and queryable. Use chunked inserts/upserts for backfill and company creation.

### 5.4 Organization consistency

The database cannot easily enforce “company.organization_id = product.organization_id” with a simple FK. Enforce it in the company-availability service and in the integrity check:

- Company resolver must provide the active company.
- Product lookup must use organization scope.
- Service must reject mismatched company/product organizations.
- Existing `invenos:isolation-check` can gain a check for orphaned/mismatched availability rows.
- No cross-organization rows may be created.

### 5.5 Product archival

- Archiving a shared product remains an organization-level lifecycle action.
- Existing `company_products` rows should remain unchanged, preserving previous availability state.
- The product global `notArchived` scope already hides archived products from operational queries.
- Unarchiving restores the product, and the company’s previous `is_active` choice determines whether it reappears operationally.
- Product deletion should cascade/remove company availability rows only when the product is permanently removed; soft delete remains non-destructive.
- Historical transactions must remain readable regardless of product availability or archive state.

### 5.6 Company provisioning

Company creation should explicitly create availability rows for all currently active, non-archived products in the organization:

- Use chunked `insertOrIgnore`/`upsert`.
- `is_active` default true for backward-compatible onboarding.
- If Invenos later chooses a selective onboarding flow, company creation can accept an explicit product selection.

### 5.7 Performance

Required indexes:

- unique `(company_id, product_id)`;
- `(company_id, is_active)` for active product listing;
- `(product_id)` for product lifecycle and backfill;
- optionally `(company_id, is_active, product_id)` for operational joins.

Do not add an active filter to every `Product` query. Add a company-availability query layer and apply it only where operational availability matters.

---

## 6. Company-Specific Pricing Model

### 6.1 Recommended schema shape

```text
company_selling_unit_prices
  id
  company_id        FK companies, cascade delete
  selling_unit_id   FK selling_units, cascade delete
  sale_price        decimal(12,2)
  timestamps

  unique (company_id, selling_unit_id)
  index (company_id)
```

Optional denormalized `product_id`:

- Useful for loading all overrides for a product in one query.
- Must be validated against `selling_units.product_id`.
- If omitted, join `selling_units` to get product context.

**Recommendation:** include `product_id` for query convenience and add a service-level consistency check; keep `(company_id, selling_unit_id)` unique. If avoiding denormalization, omit `product_id` and use a join.

### 6.2 Effective price resolution

```text
effective_price(company, selling_unit) =
    company_selling_unit_prices.sale_price
    ?? selling_units.sale_price
```

- Organization default remains the source of truth when no override exists.
- Removing an override deletes the row and immediately restores fallback.
- Company price changes never update `selling_units.sale_price`.
- Selling-unit definitions and default prices remain organization-catalog managed.

### 6.3 All selling units

The override table is per selling unit, not only the default unit:

- 1 piece, 5 pieces, 10 pieces, custom units can each have separate company overrides.
- A company with no overrides for a product inherits every organization default.
- A company can override one unit and inherit the rest.

### 6.4 Transaction snapshots

Existing `sale_items.unit_price` and `purchase_bill_items.unit_cost` are snapshots. They must not be recalculated from current company or organization prices.

This means:

- Historical sale totals remain stable after a price override changes.
- Returns use the original sale item price/cost where existing return rules require it.
- Reports aggregate historical line totals, not current effective prices.

### 6.5 POS pricing validation

Current POS behavior permits manual `priceOverrides` and the server trusts the submitted `unit_price`. The proposed architecture should decide one of:

1. **Catalog-effective price is authoritative:** server resolves the company effective price and rejects/ignores client prices except for an explicitly authorized manual override.
2. **Manual override is allowed by permission:** POS can submit a reason and an authorized user can override; server validates it against effective price policy and records an audit trail.

**Recommendation for the next implementation:** server resolves the effective company price for normal sales; keep manual override as an explicit permissioned exception rather than an implicit client trust. Existing `sale_items.unit_price` remains the snapshot of the amount actually charged.

### 6.6 Purchase costs

Company purchase costs remain independent:

- `purchase_bill_items.unit_cost` is the actual purchase cost.
- `company_product_stock.average_cost` / `last_purchase_cost` are company cost state.
- Company selling prices do not affect inventory valuation or purchase cost.
- Organization `default_purchase_cost` remains a shared procurement default where used.

---

## 7. Activation Defaults

### Model comparison

| Model | Behavior | Fit |
|---|---|---|
| **Model 1 — Automatic all** | Every company gets every product active | Highest backward compatibility; weakest selective control |
| **Model 2 — Selective empty** | New company starts with no products | Clean control; disruptive migration/onboarding |
| **Model 3 — Hybrid** | Existing companies backfilled active; new companies choose all or selected | Best migration path and future flexibility |

### Recommendation: Model 3 Hybrid with conservative defaults

1. **Existing companies:** backfill all non-archived organization products as `is_active = true`. This preserves the current product list and POS behavior.
2. **Existing archived products:** do not activate; product archive state already hides them.
3. **New companies:** default to all non-archived organization products active to preserve Invenos’ current “shared catalog visible immediately” behavior. A later onboarding choice can offer “start with selected products.”
4. **New products:** default to active for all companies in the organization to preserve current visibility. An organization-level “publish to selected companies” option is a later product decision.
5. **Company deactivation:** explicit, reversible, and retained with stock/history.
6. **Price overrides:** none by default; inherit organization prices.

This is a hybrid because availability is explicit and can be selectively disabled after onboarding, while the initial data preserves current behavior.

### Unresolved policy

- Whether new products should be inactive for companies until explicitly activated.
- Whether new companies should start empty rather than all-active.
- Whether organization admins can choose “publish to all” versus “selected companies” at product creation.

These require a product decision, not a schema decision.

---

## 8. Migration / Backfill Strategy

### 8.1 Schema creation

Add two tables:

- `company_products`
- `company_selling_unit_prices`

No existing product, stock, sale, purchase, or return table needs a destructive change.

### 8.2 Backfill company availability

For each organization:

1. Find its companies.
2. Find non-archived products in that organization.
3. Insert `company_products` rows for each company/product pair.
4. Set `is_active = true`, `activated_at = now()`, system/null `created_by`.
5. Chunk by product/company to avoid oversized inserts.
6. Skip archived products; they remain hidden by the product archive scope.
7. Do not create price overrides.

### 8.3 Backfill rationale

This preserves:

- current product visibility;
- current zero-stock behavior for companies that never used a product;
- current POS/purchase product selection;
- current sales/purchase/return history.

### 8.4 Rollback

Rollback can drop the two new tables. Product definitions, stock rows, and transaction history remain untouched. If availability is used only as an additional filter, removing the tables returns the system to shared-catalog behavior.

### 8.5 Integrity safeguards

Add to `invenos:isolation-check` or a dedicated command:

- company-product organization mismatch;
- missing availability rows for non-archived organization products where the policy requires them;
- duplicate `(company_id, product_id)` rows;
- company price rows whose selling unit belongs to another organization;
- company price rows with no matching company/product availability (or allow price rows independent of active state if intentional);
- stock rows without availability rows when policy requires availability.

Do not delete historical transaction data during migration.

---

## 9. Company Provisioning Behavior

### New company

On company creation, within the same transaction:

- create the company and memberships as today;
- create `company_products` rows for all active, non-archived organization products;
- create no price overrides;
- create no stock rows.

The current `CompanyManagementController::store()` only creates company/memberships. Future provisioning should add availability rows there or in a dedicated provisioning service.

### New organization product

On organization catalog creation:

- create the product definition;
- create availability rows for every company in the organization if the default policy is active;
- create no stock rows;
- create no company price overrides.

Bulk insert by organization/company; avoid one query per company/product.

### Product archive/delete

- Archive: leave `company_products` and price rows; product archive scope hides it.
- Unarchive: restore prior availability state.
- Soft delete: preserve rows/history; product remains hidden by soft-delete scope.
- Permanent delete: cascade company availability, price overrides, and stock rows only after the existing lifecycle safety checks.

---

## 10. Authorization Design

### Existing permissions

- `organization.catalog.manage` — shared product definition/catalog administration.
- `products.view` — company product visibility.
- `products.create/edit/delete` — legacy company product permissions retained in the map.
- `inventory.adjust_stock` — company stock adjustments.
- `sales.create`, `purchases.create`, `returns.manage` — operational transactions.

### Recommended permissions for company availability and pricing

**Availability**

- View availability: existing `products.view`.
- Activate/deactivate: existing `products.edit` or a new `products.availability.manage` permission.
- Bulk activation/deactivation: same permission and transactional service.

**Company-specific prices**

- View effective prices: existing `products.view`.
- Set/remove company price overrides: existing `products.edit` for the initial implementation.
- If price control needs to be admin-only, introduce `products.price_override` later with a documented rationale; do not add a new permission prematurely.
- Organization catalog defaults remain under `organization.catalog.manage`; company users cannot change them.

### Important boundaries

- Company roles must not gain `organization.catalog.manage`.
- Organization admins must not automatically gain company operational permissions; they can manage organization catalog definitions, but company price overrides/activation require company permissions unless a deliberate organization-level delegation is approved.
- Platform admin status does not bypass company or organization catalog permissions.
- Cross-organization product/price rows are rejected server-side.

### Suggested authorization matrix

| Action | Organization Admin/Owner | Company Admin | Manager | Cashier |
|---|---|---|---|---|
| View organization catalog | Yes | Only via company visibility | Only via company visibility | Only via company visibility |
| Edit shared product definition | Yes | No | No | No |
| Activate/deactivate company product | No by default | `products.edit` | `products.edit` | No |
| Set company price override | No by default | `products.edit` | `products.edit` (or future price permission) | No |
| View effective company price | No company context | Yes (`products.view`) | Yes | Yes (if product visible) |
| Adjust stock | No company context | Yes | Yes | No |
| Sell/purchase/return | No company context | Existing permissions | Existing permissions | Existing permissions |

The Manager price-control decision is unresolved: if price overrides are treated as operational configuration, `products.edit` is consistent; if they are treated as financial control, a separate permission is justified.

---

## 11. UX Design

### 11.1 Workspace organization catalog

Keep the current Workspace catalog:

- Shared products.
- Shared definitions.
- Organization defaults.
- Categories.
- Packaging.
- Selling units and organization default prices.

No company stock/history/prices belong in Workspace.

### 11.2 Company ERP

**Recommendation:** extend the existing Inventory/Product experience rather than add a second product management screen.

Company Product List:

- default filter: Active.
- additional filter: Inactive / All.
- columns: product, SKU, category, unit, effective company selling price, stock, status, availability.
- actions: view, activate/deactivate, bulk availability.
- company admins/managers see availability actions according to permission.

Company Product Detail:

- organization definition (read-only for company users).
- company availability toggle.
- effective selling prices per selling unit.
- optional company override inputs with “Use organization default” reset.
- company stock/cost/history in the existing company tabs.
- archive/deactivate distinction:
  - archive = organization lifecycle;
  - deactivate = company availability.

Organization Catalog Detail:

- shared definition and organization default prices.
- no company stock/cost/availability controls.

### 11.3 Example interaction

```text
Organization Catalog: Product A
  Default 1 piece: PKR 1,000
  Default 5 pieces: PKR 4,500

Company A:
  Active
  Override 1 piece: PKR 1,100
  Override 5 pieces: PKR 4,800
  Stock: 50

Company B:
  Inactive
  No overrides
  Stock: 0

Company C:
  Active
  Inherits organization prices
  Stock: 25
```

Company A’s POS sees PKR 1,100 / 4,800. Company C sees PKR 1,000 / 4,500. Company B’s POS does not show the product. Historical sales remain at their original line prices.

---

## 12. POS Impact

### Product search and picker

- POS must return only products where:
  - product.organization_id = active organization;
  - product is not archived/deleted;
  - `company_products.is_active = true` for the active company.
- Barcode/SKU fast paths must use the same active-company availability scope.
- Product search remains organization-scoped; company availability filters operational results.

### Cart pricing

- Product payload must include effective company prices:
  - company override if present;
  - otherwise organization `selling_units.sale_price`.
- Cart displays effective price.
- Manual price overrides should be explicit, permissioned, and audited if retained.
- Cart item should retain the serving selling unit and price snapshot.

### Sale creation

- Server must resolve the effective company price and validate the submitted line price according to policy.
- Server should reject unavailable products for new sales.
- Server should preserve the actual charged price and cost snapshot in `sale_items`.
- Server should reject cross-company/out-of-organization products.
- Existing `SaleService` currently trusts client `unit_price` (`SaleService.php:99, 104-105, 186-188`); this must change in a future implementation.

### Historical sales

- Existing sale items remain readable even when the product is later inactive or archived.
- No recalculation from current effective price.

---

## 13. Purchase Impact

### Product selection

- New purchase bills should show active company products.
- Inactive products should not be added to new purchase bills unless a deliberate “receive inactive stock” policy is approved.
- Cross-organization products remain rejected.

### Cost

- Purchase cost remains company-owned.
- Company price overrides do not affect purchase cost, average cost, last purchase cost, or inventory valuation.
- Inactive products may still need historical purchase detail and returns.

### Returns

- Purchase returns must remain possible for historically purchased inactive products.
- Original purchase item and snapshot cost remain authoritative.
- Activation filters must not hide historical purchase detail/returns.

---

## 14. Inventory Impact

### Stock records

`company_product_stock` remains independent of availability:

- active product with zero stock;
- active product with stock;
- inactive product with stock;
- inactive product with no stock.

Deactivation must not delete stock or cost rows.

### Product list/detail

- Company Inventory shows active by default.
- Inactive products with stock should be reachable through an Inactive filter or direct detail link.
- Product detail shows both availability and inventory status distinctly.

### Adjustments

Recommended default: allow stock adjustments for inactive products if the user has `inventory.adjust_stock`, because the company may need to clear, write off, or reconcile remaining stock. This is an operational action, not a sale. The UI should warn that the product is inactive.

Alternative: block adjustments for inactive products until reactivation. This is simpler but can trap stock. It should be an explicit policy decision.

### Valuation and low-stock

- Inventory valuation should continue to include actual company stock even if inactive.
- Low-stock alerts should generally target active products; inactive stock should not create operational alerts unless the business explicitly wants it.
- Reports must not drop historical or inactive stock without a clear scope option.

### Reports

- Stock reports should support active/inactive/all filters.
- Historical stock ledgers and transaction reports must not filter out inactive products.
- Organization catalog exports are organization-scoped; company stock exports are company-scoped.

---

## 15. Historical Transaction Considerations

Existing transaction snapshots already protect history:

- `sale_items.product_name`, `packaging_name`, `base_quantity`, `unit_price`, `cost_price`, `total`;
- `purchase_bill_items.product_name`, `unit_cost`, `unit_cost_base`, `total_cost`;
- `return_items` and original sale/purchase references;
- `inventory_transactions` company/product references.

Future rules:

- Never recalculate historical prices from `company_selling_unit_prices` or `selling_units.sale_price`.
- Never hide returnable historical lines because the product is inactive.
- Never delete product availability rows as a substitute for deactivation.
- Never cascade-delete company price/availability rows on soft product deletion.
- Preserve line-item product names and price snapshots even if product definitions change.

---

## 16. Testing Strategy

### Schema/model tests

- `company_products` unique `(company_id, product_id)`.
- `company_selling_unit_prices` unique `(company_id, selling_unit_id)`.
- Company/product organization mismatch rejected.
- Company/selling-unit organization mismatch rejected.
- Cascade behavior for hard product/company deletion.

### Activation tests

- Existing company backfill creates active rows for all non-archived products.
- New company provisioning creates active rows.
- New product activation default.
- Activate/deactivate/reactivate.
- Bulk activate/deactivate.
- Inactive product with stock remains in inventory/valuation.
- Archived product does not appear in operational searches.
- Tenant isolation for availability rows.

### Pricing tests

- No override = organization default.
- Override one selling unit.
- Override multiple units.
- Remove override = fallback.
- Company A price does not affect Company B.
- Company price does not mutate `selling_units.sale_price`.
- Organization catalog price update changes fallback for companies without overrides, not historical transactions.
- POS/sale uses effective company price.
- Sale snapshot preserves charged price.
- Purchase cost remains independent.
- Price override authorization.

### Operational tests

- POS list/search only active.
- Barcode/SKU search only active for POS.
- Purchase picker only active.
- Inactive product cannot be sold/purchased for a new transaction.
- Inactive product remains returnable via original transaction.
- Inventory adjustment policy for inactive stock.
- Reports and exports include historical/inactive records appropriately.
- Dashboard low-stock counts active products only; valuation includes actual stock.
- Existing cross-company and cross-organization isolation tests remain unchanged.

---

## 17. Implementation Phases

### Phase 1 — Schema and models

- Add `company_products`.
- Add `company_selling_unit_prices`.
- Add models, relationships, unique constraints, indexes.
- Add company/product and company/selling-unit consistency services.

### Phase 2 — Backfill and provisioning

- Backfill existing companies × non-archived products active.
- Add company-creation availability provisioning.
- Add product-creation availability provisioning/default policy.
- Add `invenos:isolation-check` consistency checks.
- Define rollback and chunking strategy.

### Phase 3 — Read services

- Add company product availability query/service.
- Add effective company price resolver.
- Keep `ProductService` as organization catalog service.
- Add operational product search for POS, clinic, and purchases.
- Add company product list/detail payloads with effective price and availability.

### Phase 4 — Transaction enforcement

- POS/purchase active-product validation.
- Effective price resolution and server-side price validation.
- Price override permission and audit policy.
- Preserve sale/purchase line snapshots.
- Add inactive product return behavior.

### Phase 5 — Inventory/reporting

- Active/inactive inventory filters.
- Stock valuation including inactive stock.
- Low-stock alerts active only.
- Historical reports/exports include inactive records.

### Phase 6 — Authorization and UI

- Reuse `products.view` / `products.edit` initially.
- Add organization catalog defaults view.
- Add company availability and price override controls to existing Inventory/Product detail.
- Add bulk activation controls.
- Add permission and UI tests.

### Phase 7 — Documentation and rollout

- Update architecture docs and authorization matrix.
- Run full suite and production frontend build.
- Publish migration/backfill runbook.
- Roll out read-only availability first, then pricing overrides.

---

## 18. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| N×M availability rows | Storage/backfill time | Chunked inserts, indexes, bulk upsert |
| New company product list changes | Onboarding disruption | Hybrid all-active default |
| New product defaults | Unexpected company visibility | Explicit default policy and admin control |
| Inactive products with stock | Operational confusion | Inactive filter, warning, valuation retained |
| Client price trust | Incorrect/underpriced sales | Server effective-price resolution and optional override permission |
| Manager price overrides | Financial control risk | Decide `products.edit` vs dedicated price permission |
| Historical recalculation | Broken history | Never recalculate snapshots; tests for historical totals |
| Activation filter applied too broadly | Lost returns/reports | Apply availability only to new operational flows, not historical queries |
| Product archive vs company deactivation confusion | Users disable wrong layer | Keep separate controls and labels |
| Cross-organization availability/price rows | Data isolation breach | Service guards, integrity check, composite FKs/indexes |
| Product deletion cascade | Data loss | Preserve soft-delete behavior; hard delete only through lifecycle safeguards |
| Company membership not required for org catalog | Already handled by Workspace catalog; company availability is separate | Company availability remains company-context scoped |

---

## 19. Alternatives Considered

| Model | Description | Advantages | Disadvantages | Fit |
|---|---|---|---|---|
| A — Shared catalog + company stock | Current | Simple; preserves history; no new tables | No company selection; shared prices | Current baseline |
| B — Shared catalog + company activation | Add `company_products` only | Clean availability; pricing still shared | Companies cannot set prices | Good if pricing remains centralized |
| C — Shared catalog + activation + company pricing | Add availability and price override tables | Best multi-company flexibility; defaults preserved | More query/validation/UI complexity | Recommended |
| D — Company-owned definitions | Duplicate products per company | Strong independence | Duplication, SKU/barcode divergence, migration and maintenance cost | Not recommended |

### Recommendation

Choose **Model C**.

Reasons:

- It preserves organization product identity and shared catalog maintenance.
- It lets companies choose what they sell.
- It supports optional company pricing without mutating shared definitions.
- It keeps inventory and purchase cost company-owned.
- It preserves transaction snapshots and historical reporting.
- It aligns with the existing Company ERP / Workspace separation.

---

## 20. Final Recommendation

### Existing implementation

Invenos already has the hard part correct: organization-owned product definitions, company-owned stock/cost/movements, transaction snapshots, company isolation, and organization catalog administration. The missing layer is an explicit **company availability** and optional **company effective price** layer.

### Recommended architecture

1. Add `company_products` with unique `(company_id, product_id)` and `is_active`.
2. Add `company_selling_unit_prices` with unique `(company_id, selling_unit_id)`.
3. Keep organization `selling_units.sale_price` as the fallback default.
4. Backfill existing companies with all non-archived products active.
5. Default new companies/new products to active initially to preserve behavior; make this an explicit product policy.
6. Apply availability only to new operational flows: POS, clinic, purchases, active inventory lists.
7. Never filter historical transactions, returns, ledgers, or reports by current availability.
8. Resolve effective company prices in the server; decide whether POS manual overrides need a dedicated permission.
9. Keep company inventory/cost independent from selling prices.
10. Reuse `products.view` / `products.edit` initially; add a price-specific permission only if financial control requires separation.

### Unresolved decisions

- New product default availability across companies.
- New company default selection (all-active versus selected).
- Inactive product purchase/adjustment policy.
- Manager permission for company price overrides.
- Whether inactive stock participates in low-stock alerts and valuation.
- Whether POS manual price override remains a normal behavior, a permissioned exception, or is disabled.
- Whether organization admins can configure company price overrides without company membership.

Until these are decided, the current Model A behavior remains the implementation baseline.
