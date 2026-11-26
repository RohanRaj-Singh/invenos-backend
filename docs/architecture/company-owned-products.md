# Company-Owned Products & Catalog Templates

**Status:** Implemented end-to-end. `products` are company-owned; the organization catalog holds clone-on-import templates; the adoption and price-override runtime paths are removed.

---

## 1. The model

```
ORGANIZATION                                    COMPANY A                  COMPANY B
────────────                                    ─────────                  ─────────
product_templates  (snapshot, no stock)         products #101              products #205
  ├ created automatically on product save         company_id = A             company_id = B
  ├ or published manually                         own name, sku, price       own name, sku, price
  └ never linked live to a product                   │                          │
        │  import → CLONE                            ▼                          ▼
        └──────────▶ new independent product   company_product_stock      company_product_stock
```

Three tables of record:

| Concept | Table | Owner |
| --- | --- | --- |
| Catalog template | `product_templates` (+ `product_template_selling_units`, `product_template_packaging`) | Organization |
| Operational product | `products` (`company_id`, `template_id`) | Company |
| Stock / cost / status | `company_product_stock` | Company |

- **Import means clone.** `ProductTemplateService::cloneIntoCompany()` creates a new `products` row with its own units and packaging. Editing one company's product never touches another's or the template.
- **Publishing means copy.** `ProductPublishService` snapshots a product into a template. It never links live.
- `products.template_id` is **provenance only** — it records where a product came from and whether it used an existing template. Nothing propagates through it.

---

## 2. The eight publishing rules

| Rule | Where enforced |
| --- | --- |
| 1. New company product auto-publishes a template unless opted out / unpermitted | `ProductController::store` → `ProductPublishService::publishOnCreate()`; skipped when `add_to_catalog=false` or no `organization.catalog.manage` |
| 2. Template is a snapshot, not a live relationship | `ProductTemplateService::createFromProduct()` copies values only |
| 3. Existing products publishable singly/bulk | `ProductPublishService::publish(..., force: true)` |
| 4. Importing a template creates a company-owned product | `ProductTemplateService::cloneIntoCompany()` |
| 5. Editing a product never modifies its template | company update writes `products` only (§ `ProductService::update` context split) |
| 6. Updating a template never modifies products | template edits never touch `products` |
| 7. Stock, costs, suppliers, sales, purchases never published | `ProductTemplateService::FORBIDDEN_FIELDS`; template schema has no such columns |
| 8. Similar products suggested during creation | duplicate detection, § 3 |

---

## 3. Duplicate handling (publishing)

Signals, strongest first:

| Signal | Confidence |
| --- | --- |
| Barcode exact | strong |
| SKU exact | strong |
| Normalised name + category | medium |
| Normalised name | weak |

- **Strong match** → no new template. The product links `template_id` to the existing one.
- **Medium / weak match** → no new template. A `template_publish_suggestions` row is recorded (`status=pending`) so a human can choose *use existing*, *create separate*, or *skip*.
- **No match** → publish normally.

Matches are **never auto-merged** and no template is rewritten because of a match.

---

## 4. Product import / ownership migration commands

| Command | Purpose |
| --- | --- |
| `inventory:ownership-report [--product=] [--json]` | Evidence and verdict per product; fails on conflicts |
| `inventory:migrate-ownership [--dry-run] [--product=] [--force]` | Split shared products, assign single-owner products, convert catalog rows to templates |
| `inventory:verify-ownership` | Asserts every product is company-owned and all history follows that ownership |
| `inventory:verify-prices` (planned) | Compares cloned prices to the old resolved company prices before retiring the override table |

### Evidence rule (never guess)

Ownership is derived from **all** witnesses, not just `company_products`:

| # | Source |
| --- | --- |
| 1 | `company_products` adoption |
| 2 | `sale_items` → `sales.company_id` |
| 3 | `purchase_bill_items` → `purchase_bills.company_id` |
| 4 | `inventory_transactions.company_id` |
| 5 | `company_product_stock.company_id` |
| 6 | `company_selling_unit_prices.company_id` (weak: requires human confirmation alone) |
| 7 | `return_items` → `returns.company_id` |

Verdicts: `assign` (one company), `split` (several), `template` (none), `conflict` (unattributable — null-company documents, orphaned line items, overrides with no operational evidence). A single conflict blocks the migration unless `--force`.

### Split, per company

Clone product + units + packaging, copy that company's price override into the clone's unit price, repoint **only that company's** `sale_items` / `purchase_bill_items` / `inventory_transactions` / `company_product_stock` / `return_items`, and remap `sale_items.selling_unit_id` (no FK — skipping it breaks old invoices silently). The original row becomes the organization template.

---

## 5. Runtime ownership (Phase 3b) — done

- `Product` uses `BelongsToCompany` (qualified `products.company_id` scope). `organization_id` is retained as the owning company's organization for reports and is set from the company on create.
- `company_products` adoption and `company_selling_unit_prices` are **no longer read at runtime**. `CompanyProductAvailabilityService` and `CompanySellingPriceService` are deleted.
- `ProductService::search`, `InventoryService`, `InventoryReportService`, `DashboardReportService`, `SaleService`, `PurchaseService` no longer filter or price via adoption/overrides. Prices come from `selling_units.sale_price`.
- Company product create/edit requires `products.edit` in the active company; organization templates require `organization.catalog.manage`.
- `RecycleBinController`, `ProductPolicy::deleteBlocker` and archive/delete are company-scoped by ownership.
- `OrganizationCatalogController` and `CompanyProductImportController` operate on templates and clone on import.

## 5a. Frontend (Phase 4) — done

- `ProductDetails` no longer renders the Deactivate control or the Company Selling Prices panel; both were removed with their dialogs, banners and component.
- The product form has an "Add to shared catalog" opt-out (`add_to_catalog`), default on, only shown when creating in a company.
- The import page labels templates as "Imported" and explains clone-on-import.

## 5b. Price preservation & cleanup (Phase 5) — done, with the physical drop intentionally deferred

New commands complete the data side:

| Command | Purpose |
| --- | --- |
| `inventory:apply-price-overrides [--dry-run]` | Folds each company override into its owning product's `selling_units.sale_price` |
| `inventory:verify-prices` | Fails if any override is not the owning product's price, or belongs to a non-owning company |

`inventory:migrate-ownership` applies overrides for in-place (`assign`) products too, so a single-company product keeps its negotiated price.

**The `company_products` and `company_selling_unit_prices` tables are not dropped in this release.** They are physically retained, unreferenced by runtime code, because `inventory:ownership-report` / `inventory:migrate-ownership` read them as migration evidence — dropping them in the same deploy would break that tooling on real data. The drop is a documented follow-up release, gated on `inventory:verify-prices` passing in production. `products.organization_id` is likewise retained as a denormalized column used by report queries.

Removed dead code: `CompanyProduct`, `CompanyProductAvailabilityService`, `CompanySellingPriceService`, `CompanySellingUnitPrice`, `CompanyProductProvisioningService`, `BackfillCompanyProductsCommand`; the historic `backfill_company_products` migration is now a no-op.

---

## 6. Tests

| File | Covers |
| --- | --- |
| `tests/Feature/Company/CompanyPriceIsolationTest.php` | Company-owned price/name isolation; cross-company product id is 404; POS uses the company price |
| `tests/Feature/Foundation/ProductTemplateSchemaTest.php` | Phase 1 schema + templates carry no operational fields |
| `tests/Feature/Company/ProductOwnershipEvidenceTest.php` | Evidence from every witness; conflicts never guessed |
| `tests/Feature/Company/SplitOwnershipMigrationTest.php` | Assign / split / template verdicts, unit remap, dry-run, conflict refusal |
| `tests/Feature/Foundation/ProductSkuScopeTest.php` | SKU unique per company |
| `tests/Feature/Products/TemplateClonePublishTest.php` | Clone isolation, idempotent import, publish rules, duplicate handling |
| `tests/Feature/Company/CompanyProductImportTest.php` | Catalog import clones templates; idempotent; cross-org refused |
| `tests/Feature/Company/ProductCatalogGovernanceTest.php` | Template governance; template edits never touch products |
| `tests/Feature/Workspace/OrganizationCatalogTest.php` | Workspace template CRUD, retirement, cross-org rejection |
| `tests/Feature/Company/PriceParityTest.php` | Apply-overrides then verify-prices; non-owning override reported |
| `tests/Feature/Company/CompanyStockIsolationTest.php` / `DashboardStockIsolationTest.php` / `StockWorkflowIsolationTest.php` / `RecordAccessIsolationTest.php` | Per-company stock, costs, movements and product-detail access |

---

## 7. Stabilization pass (post-implementation audit)

A focused audit of the affected surface fixed these inconsistencies:

**Contracts / correctness**
- `CompanyProductImportController::catalog` paginated twice, so `meta.total`/`last_page` reported only the current page. Now a single paginated query; imported state is a separate lookup. Regression test covers 11 templates at `per_page=10`.
- The import picker contract renamed the adoption-era `availability_is_active` sentinel to `already_imported` (backend + `CatalogImport.tsx`).
- Removed the dead `availability_is_active` cast on `Product`, the unused `ProductService::normalizeCreateData`, and the `companyProducts` relation/model remnants.
- `catalog.manage` gate extended to accept the active company's `products.edit`, so company-owned products behave consistently with template governance. Product delete now requires `products.delete` (managers can edit but not delete).

**UI / UX integrity**
- Removed the non-functional Active/Inactive (adoption) filter from `ProductFilters`, its query params, and the `Inactive` badges in `ProductTable`/`ProductCardView`.
- `ProductDetails` now routes Archive/Delete/Restore to the template endpoints when in catalog mode (previously always hit `/inventory/product/*`), and labels them Retire/Restore/Delete Template. Lifecycle and Edit are gated by `products.edit` in company mode.
- Catalog detail supplies a `lifecycle` payload so a retired template can be restored from its page.
- `ProductList` and `ProductForm` use catalog/template wording ("Product Templates", "Add Template") and gate create/import on `products.edit`; the empty-state copy describes clone-on-import instead of adoption.
- The organization catalog now supports the shared category filter (matched on `category_name`).

**Tests added/updated**
- `CompanyProductImportTest::test_import_picker_reports_the_full_template_total_when_paginated`
- `ProductCatalogGovernanceTest::test_company_admin_with_products_edit_can_manage_company_products`
- `OrganizationCatalogTest::test_retired_template_detail_offers_restore`
- `RouteAuthorizationTest` split into platform-only lifecycle (sales/purchases) and product-delete permission checks (manager/cashier denied, admin passes).

**Post-migration data repair — purchase cost**
- `ProductCloneService::cloneForCompany` now copies `default_purchase_cost` and `opening_cost` (it previously copied stock/price/units but dropped the product-level purchase cost, so every split clone showed a null purchase price).
- `inventory:backfill-purchase-costs [--dry-run]` restores the cost on products already cloned: it matches a clone to its retired original by `(organization_id, sku)` and copies `default_purchase_cost`/`opening_cost`; if no original cost exists it falls back to `last_purchase_cost`. Existing non-null costs are never overwritten.
- Covered by `SplitOwnershipMigrationTest` (clone keeps the cost) and `PurchaseCostBackfillTest` (restore, fallback, no-overwrite).

**E2E artifact cleanup**
- The inventory category filter was showing `E2E Category <timestamp>` rows left by the Playwright suite running against a shared database.
- `invenos:purge-e2e-artifacts [--dry-run]` removes `E2E Category %` rows that no product references; referenced ones and other E2E data are only reported. Covered by `PurgeE2eArtifactsTest`.
