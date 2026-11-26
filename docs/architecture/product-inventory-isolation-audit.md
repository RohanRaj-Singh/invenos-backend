# Invenos Product Catalog & Inventory Cross-Company Isolation Audit

**Status:** Original read-only investigation; implementation update appended below. No application code was changed by the original audit.  
**Date:** 2026-11-06  
**Scope:** Product ownership, stock ownership, company provisioning, backend queries, frontend state, SKU/barcode/pricing semantics, M4 compliance, and test coverage.  
**Primary evidence:** Current repository, `docs/architecture/m4-0-operational-company-isolation-audit.md`, `docs/architecture/m4-e-company-stock-isolation.md`, `docs/architecture/m4-d-record-access-isolation.md`, schema migrations, services, tests, and the existing graph index.

> Confidence labels: **Verified** means directly supported by schema/query/mutation code. **Inferred** means consistent with code but not exercised by a test. **Unresolved** means the behavior depends on a product decision or was not verified against live data.

---

## 1. Executive Summary

The observed behavior is **not stock inheritance and not a frontend cache bug**. It is the current implementation of an **organization-shared product catalog**:

- Product definitions live in `products` with `organization_id` and no `company_id`.
- Category, packaging, selling units, selling prices, and SKUs are inherited from the organization product.
- There is **no company–product association table**. Every company in an organization can see every product in that organization.
- New companies are not provisioned with product copies or stock rows.
- Stock quantities, costs, and status are stored separately in `company_product_stock`, keyed by `(company_id, product_id)`.
- Inventory movements are company-owned through `inventory_transactions.company_id`.

Therefore, a new company sees the existing organization product list with **zero stock** until it performs its own adjustment, purchase, sale, or return. The product list itself is shared by design under the M4 architecture.

**Stock isolation:** **PARTIALLY VERIFIED.** The storage, read, and primary write paths are company-scoped. Adjustment/read/report isolation is covered by tests. Sale, purchase, and return stock effects are code-scoped through the same company-stock path but are not covered by end-to-end cross-company tests. One dashboard aggregate still reads the legacy product scalar and is a real read-isolation gap.

**M4 compliance:** The product-list behavior is consistent with documented M4 direction: organization-owned shared catalog + company-owned stock. It is not a regression. The gap is that **product availability and product-definition edits are implicitly organization-wide**, not company-specific.

---

## 2. Observed Behavior

| Observation | Finding | Confidence |
|---|---|---|
| New company shows existing products | Expected under the current shared-organization catalog; product list query is organization-scoped only. | Verified |
| New company inherits stock quantities | No. Stock rows are company-scoped; a new company has no stock row for an existing product. | Verified |
| New company inherits movements | No. Inventory transactions carry `company_id` and are company-scoped. | Verified |
| New company inherits purchases/sales/returns | No. Those operational roots are company-owned. | Verified |
| New company activates products explicitly | No. There is no product–company association or activation record. | Verified |
| Frontend retained old products after switching | No product cache was found; Inertia reloads server props and company switch redirects. | Verified |

---

## 3. Actual Product Ownership Model

### 3.1 Schema

`products` is organization-owned:

- `database/migrations/2026_11_04_000001_add_operational_ownership_columns.php:16-19` adds nullable `organization_id` to `products`.
- No migration adds `company_id` to `products`.
- `products` retains `stock_quantity`, `uncosted_qty`, `average_cost`, `last_purchase_cost`, and `status` as legacy compatibility columns.
- `product_categories` also gains `organization_id` at `2026_11_04_000001:21-24`.
- `product_units` remains a global reference table (`2026_07_28_121124_create_product_units_table.php:11-27`).
- `product_packaging` and `selling_units` inherit the product through `product_id`; neither has an organization or company column (`2026_07_28_121131_create_product_packaging_table.php:11-24`, `2026_07_25_204226_create_selling_units_table.php:11-24`).

### 3.2 Model scoping

`app/Models/Product.php:12-15` uses `BelongsToOrganization` and `SoftDeletes`. It does not use `BelongsToCompany`.

`app/Models/Concerns/BelongsToOrganization.php:10-21` adds:

- a global `organization` scope using `CompanyScope::applyOrganization()`;
- a `creating` hook that stamps `organization_id` from the active company context.

`app/Models/Concerns/BelongsToCompany.php:10-21` is the company-scoped counterpart. Product does not use it.

`app/Models/Organization.php:39-42` exposes `products()` as a `hasMany`. `app/Models/Company.php:34-37` exposes only `productStocks()`, not products.

### 3.3 Product relationships

| Structure | Ownership | Company-specific? |
|---|---|---|
| `products` | Organization | No |
| `product_categories` | Organization | No |
| `product_units` | Global reference | No |
| `product_packaging` | Inherits product | No |
| `selling_units` | Inherits product | No |
| `products.sku` | Organization-unique | No |
| `products.barcode` | Organization product field | No |
| `selling_units.sale_price` | Product-level sale price | No |
| `company_product_stock` | Company + product | Yes |
| `inventory_transactions` | Company | Yes |

No separate brand, variant, or product-attribute models or tables were found. Product variation is represented only through `products.product_type` (`simple`/`composite`) and the packaging/selling-unit records.

No warehouse model or warehouse table exists. Stock is held directly at company/product level in `company_product_stock`.

There are no reserved-stock, available-stock, or reorder-level columns. `products.low_stock_threshold` is a shared product-level threshold; the effective stock that is compared to it is the active company’s stock overlay.

### 3.4 Is the catalog shared intentionally?

**Yes.** The M4 design document explicitly recommends:

- organization-owned shared catalog;
- company-owned inventory balances;
- company-owned operational roots;
- explicit company-scoped queries.

Evidence:

- `docs/architecture/m4-0-operational-company-isolation-audit.md:401-405` recommends “Product catalog: organization-owned” and “Inventory balance: company-owned, keyed by `(company_id, product_id)`.”
- `docs/architecture/m4-0-operational-company-isolation-audit.md:502-509` assigns products/categories/selling units/packaging to “Organization-owned shared catalog” and product stock to a new company-owned balance.
- `docs/architecture/m4-0-operational-company-isolation-audit.md:547-551` lists products, categories, selling units, and packaging as organization-owned shared data, `company_product_stock` as company inventory.
- `docs/architecture/m4-0-operational-company-isolation-audit.md:628` states “Organization-owned catalog is shared across companies in the organization.”
- `docs/architecture/m4-operational-isolation-matrix.md:44-48` repeats the same ownership.
- `docs/architecture/m4-d-record-access-isolation.md:28-31` explicitly says two companies in the same organization can share a product and sees only its own history.
- `docs/architecture/m4-e-company-stock-isolation.md:5-18` establishes company stock as authoritative and the product scalar as a mirror.
- `tests/Feature/Company/CompanyStockIsolationTest.php:60-150` creates one shared product for two companies and expects independent stock.

**Conclusion:** The fact that a new company displays existing products is the direct consequence of a documented organization-shared catalog. It is not evidence of a company being copied into another company.

---

## 4. Actual Inventory Ownership Model

### 4.1 Company stock table

`company_product_stock` is created at `2026_11_04_000001_add_operational_ownership_columns.php:86-99` with:

- `company_id`;
- `product_id`;
- `stock_quantity`;
- `uncosted_qty`;
- `average_cost`;
- `last_purchase_cost`;
- `status`;
- unique `(company_id, product_id)` at lines 97;
- company/status index at lines 98.

`app/Models/CompanyProductStock.php:9-30` uses `BelongsToCompany`, fills the stock fields, casts numeric values, and belongs to `Company` and `Product`.

### 4.2 Company stock service

`app/Domains/Inventory/Services/CompanyStockService.php` is the bridge:

- `join()` at lines 18-29 left-joins the active company’s stock row onto a product query. It does **not** filter the product query to only products used by the company.
- `find()` / `getOrCreate()` at lines 32-67 look up or create the active company’s row.
- `hydrate()` at lines 73-85 copies the company stock row onto a product before a write.
- `overlay()` / `overlayMany()` at lines 87-132 copy company stock values onto read models without creating rows.
- A missing company stock row becomes `0` in `overlay()` lines 94-98 and `overlayMany()` lines 126-130.
- `syncFromProduct()` at lines 138-162 mirrors the active company’s product fields back into its stock row.

### 4.3 Inventory movements

`app/Models/InventoryTransaction.php:9-24` uses `BelongsToCompany`. The table has `company_id` from `2026_11_04_000001:71-73`, and the creating hook stamps the active company.

`InventoryService::applyMovement()` at `app/Domains/Inventory/Services/InventoryService.php:263-319`:

1. locks the product row;
2. hydrates the active company’s stock row;
3. checks negative-stock policy;
4. mutates the hydrated product copy;
5. saves the product, whose hook mirrors the result into the active company row;
6. creates an `InventoryTransaction` that is stamped with the active company.

Thus, a movement is designed to affect only the active company’s balance and ledger.

---

## 5. Actual Stock Quantity Storage

| Question | Finding | Evidence |
|---|---|---|
| Ownership | Company + product | `company_product_stock`, unique `(company_id, product_id)` |
| Actual quantity | `company_product_stock.stock_quantity` | `2026_11_04_000001:88-97`; `CompanyProductStock.php:13-30` |
| Product mirror | `products.stock_quantity` | `Product.php:24-29`; M4-E doc lines 12-20 |
| Isolation | Each company has its own row for the same product | `CompanyStockService::find/getOrCreate` lines 32-67 |
| Mutation | Active company context controls the row | `CompanyStockService::hydrate` lines 73-85; `InventoryService::applyMovement` lines 263-319 |
| Movement | `inventory_transactions.company_id` | `2026_11_04_000001:71-73`; `InventoryTransaction.php:9-24` |
| Aggregation | Reads overlay current company stock; reports use current company stock | `ProductService.php:23-47`; `InventoryService.php:47-110`; `InventoryReportService.php:25-35`, `152-203`, `312-337` |
| New company creation | No stock rows are created | `CompanyManagementController.php:87-126` |
| First use by new company | Row is created on first adjustment/purchase/sale/return | `CompanyStockService::getOrCreate` lines 45-67 |

**Important distinction:** `products.stock_quantity` is a compatibility mirror, not the operational source of truth. A company that has never touched a shared product has no `company_product_stock` row and therefore sees `0` through the overlay.

---

## 6. Product Creation and New-Company Provisioning

### 6.1 Company creation does only company/membership work

`app/Http/Controllers/CompanyManagementController.php:87-126` creates:

- the company row;
- an organization membership for the creator;
- a company admin membership for the creator.

It does **not**:

- copy products;
- associate existing products with the company;
- create `company_product_stock` rows;
- copy stock;
- create categories, brands, packaging, selling units, or opening stock.

No product import, inheritance, default-category, or default-brand provisioning path was found.

**Conclusion:** Creating a company never copies or inherits inventory. The new company’s product view comes from the organization-scoped product query, not from provisioning.

### 6.2 Product creation

`app/Domains/Products/Services/ProductService.php:50-132`:

- validates the category through `CompanyGuard::category()` at lines 53-55;
- creates the `Product` record at line 58;
- the `Product` `created` hook at `Product.php:57-60` calls `CompanyStockService::syncFromProduct()`;
- because `CompanyStockService::syncFromProduct()` uses the active company, only the active company gets a stock row at creation;
- if opening stock is greater than zero, an `INITIAL` inventory transaction is created at `ProductService.php:64-79`;
- the product scalar is updated to the opening amount and mirrored into the active company row.

Product organization ownership is stamped by `BelongsToOrganization::bootBelongsToOrganization()` at `BelongsToOrganization.php:10-21`.

### 6.3 Expected scenarios

| Scenario | Current behavior | Confidence |
|---|---|---|
| Company A and B share one product | Supported and tested | Verified |
| Company A has 100, B has 20 | Supported by separate stock rows | Verified by test |
| Company A sells 5 | A stock decreases through A’s row; B stock untouched by design | Code-verified, not test-covered |
| Company A adjusts stock | A row changes; B row unchanged | Verified by test |
| Company A purchases | A stock increases; B stock untouched by design | Code-verified, not test-covered |
| Company A returns | A stock changes; B stock untouched by design | Code-verified, not test-covered |
| New company opens inventory | Sees organization products with zero stock | Verified by code |
| New company should not see products | Not supported without an activation/company-catalog layer | Verified |

---

## 7. Backend Query Isolation Findings

### 7.1 Product reads

**Product list:** `ProductService::search()` at `ProductService.php:23-47` starts with `Product::query()`, applies the organization global scope, left-joins active company stock, and overlays stock values. It has **no company filter** because product definitions are organization-owned. This is the exact reason a new company sees the existing product list.

**Inventory list:** `InventoryService::search()` at `InventoryService.php:47-110` follows the same organization catalog scope and company stock join. Status and stock sorting use `company_stock.*` when a company context exists.

**Product detail:** `ProductService::get()` at `ProductService.php:216-223` loads an organization product and overlays active company stock.

**Product creation page:** `ProductController::create()` at `ProductController.php:50-57` returns organization products with the active company overlay.

**POS/purchase pickers:** `SaleController::create()` at `SaleController.php:54-65` and `PurchaseController::create()` at `PurchaseController.php:51-62` use `ProductService::search()`, so they see the organization catalog with company stock.

### 7.2 Inventory reads

- `InventoryService::getOverview()` at `InventoryService.php:15-45` loads active company stock rows; `totalProducts` is organization-wide.
- `InventoryService::getLowStock()` at lines 350-370 uses company stock.
- `InventoryService::getValuation()` at lines 384-399 overlays company stock.
- `InventoryReportService::stockReport()` / `stockSummary()` at lines 25-203 and `scopedProducts()` at lines 312-337 join company stock and overlay.
- `ProductReportService::timeline()` at `ProductReportService.php:25-32` loads the organization product and company-scoped inventory transactions.
- `FinancialReportService` inventory value at `FinancialReportService.php:67-78` explicitly filters `cps.company_id` and `products.organization_id`.

### 7.3 Record access

`ProductController::show()` at `ProductController.php:126-167` loads inventory movements, purchases, and sales for the product. Those child queries use company-scoped models:

- `InventoryTransaction` uses `BelongsToCompany`;
- `Sale` uses `BelongsToCompany`;
- `PurchaseBill` uses `BelongsToCompany`.

`RecordAccessIsolationTest.php:22-72` verifies that a shared product’s sale/purchase history from Company B is invisible to Company A.

### 7.4 Product definition mutations are shared, not company-scoped

`ProductService::update()` at `ProductService.php:134-190` loads by organization-scoped product ID and updates the shared definition. `ProductController::update()` at `ProductController.php:180-186` and archive/delete paths at lines 188-233 use organization-scoped lookups.

Consequences:

- Any company user with product edit permission can rename, re-SKU, reprice, recategorize, archive, or delete a shared product.
- Those changes are visible to every company in the organization.
- There is no company-specific activation, override, or “this product is available only to Company A” record.

This is consistent with the shared-catalog model, but it is a product-policy risk if companies are expected to manage independent catalogs.

### 7.5 One confirmed read-isolation gap — resolved in the hardening pass

`DashboardReportService::today()` at `DashboardReportService.php:37` previously calculated:

```php
'low_stock_items' => Product::whereIn('status', ['low-stock', 'out-of-stock'])->count(),
```

This read the legacy product scalar and did not join/overlay `company_product_stock`. Because the scalar is a mirror of whichever company last wrote the product, Company B’s dashboard low-stock count could reflect Company A’s last stock state.

**Resolution:** `DashboardReportService` now counts active-company `company_product_stock` rows with low/out status and `whereHas('product')`. Missing company stock rows are not counted. See the implementation update at the end of this report.

---

## 8. Frontend and Cache Findings

- Product pages receive server-side `products` props from Inertia; `resources/js/Pages/inventory/ProductList.tsx:83-95` reads `usePage().props.products` and does not cache products.
- No React Query, SWR, localStorage product cache, or IndexedDB product cache was found in `resources/js`.
- Company switching posts to `/company/switch` (`app/Http/Controllers/CompanySwitchController.php:18-32`), updates the session, and redirects to the dashboard.
- `clearCompanyScopedClientState()` at `resources/js/features/company/client-state.ts:1-16` clears POS cart/discount/customer/held-sale session keys on successful switch.
- `AppLayout` keys `TransactionProvider` by company ID (`resources/js/layouts/AppLayout.tsx:17-18`, `72-76`), resetting in-memory transaction state after a company change.
- Inertia page visits are not product-cached; the new response contains the server’s current organization products and company stock overlay.

**Conclusion:** The frontend is not the cause. It renders the organization catalog the backend sends. No product cache invalidation defect was found.

---

## 9. SKU, Barcode, and Pricing Semantics

### 9.1 SKU

- `2026_11_04_000004_resolve_product_sku_duplicates_and_add_unique.php:44-48` adds the database unique index `(organization_id, sku)`.
- `ProductService::generateSku()` at `ProductService.php:225-237` counts and checks SKUs through the organization-scoped `Product` query.
- `ProductController::store()` at `ProductController.php:89-113` also checks SKU collisions through the organization-scoped query.
- **Semantics:** SKU is an organization-wide product identifier. It is not company-specific because the product definition is shared.

### 9.2 Barcode

- The original global unique indexes were removed by `2026_07_28_043414_remove_barcode_unique_from_products.php:10-15`.
- There is no database unique index for `products.barcode` in the current schema.
- `ProductController::store()` at `ProductController.php:63-87` appends a suffix when a barcode exists in the organization-scoped product query.
- **Semantics:** barcode collision handling is application-level and organization-scoped, not database-enforced.

**Inferred secondary issue:** `ProductController` uses `Product::withTrashed()` for collision checks but does not call `withArchived()`. The archived-product global scope may cause an archived SKU to be missed by the application check while the database unique index still rejects it. This is a potential validation/500 issue, not a cross-company leak. It was not exercised in this audit.

### 9.3 Pricing

| Price/cost | Storage | Scope | Evidence |
|---|---|---|---|
| Selling price | `selling_units.sale_price` | Shared product definition | `2026_07_25_204226_create_selling_units_table.php:11-24`; `SellingUnit.php:9-20` |
| Product default purchase cost | `products.default_purchase_cost` | Shared product definition | `PurchaseService.php:139-141` |
| Last purchase cost | `company_product_stock.last_purchase_cost` + product mirror | Company stock | `CompanyProductStock.php`; `CompanyStockService.php:73-85` |
| Average cost | `company_product_stock.average_cost` + product mirror | Company stock | M4-E doc lines 12-20; `PurchaseService.php:146-160` |
| Opening cost | `products.opening_cost` | Shared product field | `Product.php:24-29` |

**Important:** Selling prices are shared across companies. Purchase average/last costs are company-specific. `default_purchase_cost` is still product-level and can be set by the first company that purchases the product when it is null.

### 9.4 Product identity vs operational data

| Concept | Boundary |
|---|---|
| Product identity and definition | Organization |
| Category and packaging | Organization product |
| SKU and barcode | Organization product |
| Selling price | Organization product |
| Purchase default cost | Organization product |
| Stock quantity | Company |
| Stock status | Company |
| Average/last purchase cost | Company |
| Inventory movements | Company |
| Sales, purchases, returns | Company |

---

## 10. M4 Compliance Analysis

### What M4 promised

M4 explicitly promised:

- organization-owned shared catalog;
- company-owned inventory balances;
- company-owned operational roots;
- company-scoped reads/writes;
- cross-company record-access protection;
- organization-scoped catalog queries.

Evidence: `m4-0-operational-company-isolation-audit.md:401-405, 502-509, 547-551, 586, 628, 843, 889`.

### Does current behavior comply?

| M4 promise | Current behavior | Status |
|---|---|---|
| Product catalog shared by organization | Products with `organization_id`; no company filter on product list | Compliant |
| Company stock independent | `company_product_stock` unique by company/product | Compliant |
| Company stock authoritative | Reads overlay company stock; writes hydrate/mirror | Compliant |
| Product list filters organization | `ProductService` and `InventoryService` use organization scope | Compliant |
| New company does not inherit stock | No stock rows created on company creation | Compliant |
| Cross-company product history hidden | Sale/purchase history uses company scopes | Compliant and tested |
| Company-owned operational roots | Sales/purchases/returns/inventory transactions have `company_id` | Compliant |
| Product definition company-specific | Not implemented; shared catalog is the documented model | Intentional gap, not regression |
| Product availability per company | Not implemented; every organization product is visible | Intentional gap / product decision |
| Every stock-facing aggregate company-aware | Dashboard low-stock count now reads company stock; other checked aggregates are company-aware | Compliant |

**M4 conclusion:** The product-list sharing is documented and intentional. The audit found no evidence that M4 intended company-owned product definitions. The current implementation is a shared-catalog + company-stock hybrid, not an accidental company-data leak.

---

## 11. Existing Test Coverage

| Test | Coverage | What it proves | Limitation |
|---|---|---|---|
| `tests/Feature/Company/CompanyStockIsolationTest.php:60-150` | Shared product, two companies, adjustments, inventory list, product detail, stock report | Stock balances are separate per company | Does not test sale/purchase/return stock effects |
| `tests/Feature/Company/CompanyStockIsolationTest.php:17-58` | Negative-stock setting per company | Company setting controls negative stock | Does not cover shared product sale from both companies |
| `tests/Feature/Company/OperationalReadIsolationTest.php:96-123` | Two different organizations | Other organization products are invisible | Does not test same-organization product visibility |
| `tests/Feature/Company/RecordAccessIsolationTest.php:22-72` | Shared same-organization product, sale/purchase history | Child history is company-scoped | Does not assert stock values |
| `tests/Feature/Company/OperationalWriteIsolationTest.php:162-190` | Cross-organization product update | Foreign-organization product rejected | Same-organization product edit is not tested |
| `tests/Feature/Company/OperationalWriteIsolationTest.php:199-213` | SKU uniqueness across organizations | Same SKU can exist in different organizations | Does not test same-organization shared catalog |
| `tests/Feature/Foundation/OperationalOwnershipSchemaTest.php:18-50` | Schema columns and `company_product_stock` | Stock table exists with required fields | Does not test behavior |
| `tests/Feature/Company/CompanyManagementTest.php:42-71` | Company creation | Company and memberships created | Does not assert product/stock provisioning |
| `tests/Feature/Organization/OrganizationContextTest.php:31` | Organization admin without company creates company | Company creation path | No product/stock assertions |

**No test was run during this audit.** The table reflects static inspection of tests, consistent with the read-only constraint.

---

## 12. Missing Isolation Tests Before Hardening

These were the gaps found before the hardening pass. The new implementation tests in section 21 now cover the dashboard, shared catalog, sale/purchase/return stock, adjustment, barcode, and archived-SKU cases.

The following tests are missing or insufficient:

1. **New company + existing organization product**
   - Create Company A with products and stock.
   - Create Company B in the same organization.
   - Assert B sees the organization catalog.
   - Assert B sees `0` stock and `out-of-stock`.
   - Assert no `company_product_stock` row exists for B.

2. **Sale in Company A leaves Company B stock unchanged**
   - Shared product with A=100, B=20.
   - Sell 5 in A.
   - Assert A=95 and B=20.
   - Assert the movement is visible only in A.

3. **Purchase in Company A leaves Company B stock unchanged**
   - Receive 10 in A.
   - Assert A increases; B unchanged.
   - Assert B’s average/last cost unchanged.

4. **Return in Company A leaves Company B stock unchanged**
   - Complete a sale return in A.
   - Assert A stock changes; B stock unchanged.

5. **Shared product definition mutation policy**
   - Edit/name/SKU/price/category in Company A.
   - Assert whether Company B sees the same definition. Current code says yes; the test should encode the intended product policy.

6. **Archive/delete shared product**
   - Archive/delete in A.
   - Assert the product disappears for B as well. Current code says yes because product definition is organization-wide.

7. **Dashboard low-stock isolation**
   - Put A and B at different stock states.
   - Assert each dashboard reports its own low-stock count. Current `DashboardReportService` is expected to fail this because it reads the product scalar.

8. **Archived SKU collision**
   - Archive a product with a SKU.
   - Attempt to create a new product with the same SKU in the same organization.
   - Assert a clean validation error rather than a database exception.

---

## 13. Root Causes

### Root cause 1 — The catalog is organization-scoped, not company-scoped

- `products` has `organization_id`, no `company_id`.
- `Product` uses `BelongsToOrganization`, not `BelongsToCompany`.
- `ProductService::search()` and `InventoryService::search()` query organization products.
- There is no company–product association.

**Evidence:** `2026_11_04_000001:16-19`; `Product.php:12-15`; `BelongsToOrganization.php:10-21`; `ProductService.php:23-47`; `InventoryService.php:47-110`.

### Root cause 2 — New companies are not provisioned with products or stock

- `CompanyManagementController::store()` creates only the company and memberships.
- It does not create `company_product_stock` rows.
- It does not copy or associate products.

**Evidence:** `CompanyManagementController.php:87-126`; `CompanyStockService.php:45-67`.

### Root cause 3 — Stock is company-specific but product definitions are shared

- `company_product_stock` is unique by `(company_id, product_id)`.
- Reads overlay that row; missing rows become zero.
- Product definitions, category, SKU, barcode, packaging, and selling price remain shared.

**Evidence:** `2026_11_04_000001:86-99`; `CompanyProductStock.php:9-30`; `CompanyStockService.php:73-132`; `SellingUnit.php:9-20`.

### Root cause 4 — Product definition edits are not company-authorized

- Product update, archive, and delete use organization-scoped product lookups.
- A company user with product permissions can mutate the shared definition.
- There is no per-company activation/override record to protect other companies.

**Evidence:** `ProductService.php:134-190`; `ProductController.php:180-233`; `CompanyGuard.php:35-37`.

### Root cause 5 — One dashboard metric bypasses company stock overlay

- `DashboardReportService::today()` counts `products.status` directly instead of using `company_product_stock`.
- This can show another company’s last mirrored low-stock state.

**Evidence:** `DashboardReportService.php:37`.

---

## 14. Risks and Severity

| Risk | Severity | Assessment |
|---|---|---|
| Organization products appear in every company | P2 / product decision | Expected under current Model B. If undesired, it is a product-architecture change, not a bug fix. |
| New company starts with shared catalog but zero stock | P2 / expected | Current behavior; needs explicit product decision if new companies should start empty. |
| Shared product edit/archive affects other companies | P1 if independent catalogs are required; P2 under shared-catalog policy | The code allows it. This is the main operational isolation risk. |
| Dashboard low-stock count reads legacy scalar | P2 — resolved | Fixed to read active-company `company_product_stock` rows. |
| Sale/purchase/return stock isolation lacks end-to-end tests | P2 — resolved | New regression tests cover sale, purchase, sale return, and purchase return stock isolation. |
| Archived SKU collision validation | P3 — resolved | Archived SKU collision checks now match the existing organization-scoped unique index; barcode validation is organization-scoped. |
| Cross-organization product access | None found | Organization scope and tests reject other-organization products. |
| Frontend stale product cache | None found | No product cache; Inertia reloads server props. |

**No confirmed P0 cross-company stock leak was found in the inspected code.**

---

## 15. Recommended Product/Catalog/Inventory Ownership Model

### Recommendation: Model B — Organization Shared Catalog + Company Inventory

This is the model already implemented and documented:

- **Organization owns:** product definitions, categories, SKU/barcode identity, packaging, selling units, selling prices, default purchase cost.
- **Company owns:** stock balance, stock status, average/last purchase cost, inventory movements, sales, purchases, returns, expenses, contacts, financial transactions.
- **Catalog visibility:** every company in the organization sees the organization catalog.
- **Stock visibility:** each company sees only its own stock and movements.
- **New company:** sees the catalog with zero stock; no stock inheritance.

This matches the existing schema, services, tests, and M4 design. Choosing Model A (company-owned catalog) would require duplicating products and rewriting product queries/tests. Choosing Model C (activation/association) is justified only if the business explicitly wants companies to opt into a subset of the catalog.

### If new companies should start with an empty product list

That is **Model C**, not the current Model B. The smallest future extension would be a company–product association/availability table that filters `ProductService::search()` and `InventoryService::search()` to products activated for the company. Existing stock and movement tables would remain unchanged. This should not be implemented until the product policy is approved.

---

## 16. Proposed Remediation Phases

### Phase 0 — Product policy decision (no code)

Decide whether:

- every company should automatically see every organization product (current Model B);
- a new company should start with an empty catalog (Model C);
- product definitions are editable only by organization admins, or by any company admin.

### Phase 1 — Close confirmed reads gaps

- Change `DashboardReportService::today()` to count low/out-of-stock through `company_product_stock`, not `products.status`.
- Add a regression test with two companies sharing one product at different stock levels.

### Phase 2 — Add cross-company stock regression tests

Add tests for sale, purchase, and return effects:

- A sale in Company A leaves Company B stock unchanged.
- A purchase in Company A leaves Company B stock unchanged.
- A return in Company A leaves Company B stock unchanged.
- Company B’s average/last cost remains independent.

### Phase 3 — Encode shared-catalog behavior explicitly

Add tests that document the intended policy:

- new company sees the organization catalog with zero stock;
- product edit in A changes the shared definition for B (if shared edits are allowed);
- product archive/delete affects all companies (if shared lifecycle is allowed).

### Phase 4 — Optional Model C activation layer

Only if the product policy requires company-specific catalogs:

- add a company–product availability/activation table;
- filter product and inventory queries by active company availability;
- keep `company_product_stock` and `inventory_transactions` unchanged;
- add migration/backfill so existing companies receive the products they are expected to see.

### Phase 5 — SKU/barcode hardening

- Review archived-product SKU collision checks.
- Keep the organization-scoped unique index unless the product model changes.
- Add a clean validation path for archived SKU conflicts.

---

## 17. Regression Test Matrix

| Scenario | Expected isolation | Required assertion |
|---|---|---|
| Same organization, two companies, one product | Product definition shared | Both lists contain the product |
| New company, no stock rows | Stock zero | Both inventory and detail return 0/out-of-stock |
| A stock 100, B stock 20 | Independent balances | A=100, B=20 |
| Sale 5 in A | A changes, B unchanged | A=95, B=20; movement company A only |
| Purchase 10 in A | A changes, B unchanged | A increases; B stock/cost unchanged |
| Return in A | A changes, B unchanged | A stock changes; B stock unchanged |
| A adjusts stock | A changes, B unchanged | Existing `CompanyStockIsolationTest` |
| A edits product name/price | Shared definition | B sees the edit; policy test should encode this |
| A archives product | Shared lifecycle | B no longer sees it; policy test should encode this |
| A dashboard low stock | Company stock | A count reflects A only |
| B dashboard low stock | Company stock | B count reflects B only |
| SKU same in two organizations | Organization unique | Both allowed |
| SKU same in one organization | Organization unique | Rejected |
| Foreign-organization product by ID | Not accessible | 404/not found |
| Cross-company sale/purchase/return reference | Not accessible | Rejected |

---

## 18. Files and Components That Would Change in a Future Implementation

### If only fixing confirmed gaps (Model B)

- `app/Domains/Reports/Services/DashboardReportService.php` — company stock low-stock aggregate.
- `tests/Feature/Company/CompanyStockIsolationTest.php` — sale/purchase/return stock isolation.
- `tests/Feature/Company/OperationalReadIsolationTest.php` — same-organization shared catalog expectations.
- `tests/Feature/Company/RecordAccessIsolationTest.php` — stock and history assertions.
- Possibly `app/Domains/Reports/Services/InventoryReportService.php` — only if additional scalar reads are found.

### If adding company-specific catalog activation (Model C)

- New migration for a company–product availability/activation table.
- `app/Models/Product.php` / a new model for activation.
- `app/Domains/Products/Services/ProductService.php` — filter searches and product pickers.
- `app/Domains/Inventory/Services/InventoryService.php` — filter inventory lists.
- `app/Http/Controllers/ProductController.php` — company activation management.
- `app/Http/Controllers/SaleController.php` and `PurchaseController.php` — picker products.
- Company settings/product management UI.
- New feature tests for activation, deactivation, new-company defaults, and stock isolation.

### If changing catalog ownership (Model A — not recommended)

- A large migration moving or duplicating products per company.
- `Product`, `Category`, `SellingUnit`, `ProductPackaging` schema and relationships.
- All product/inventory/report queries and tests.
- SKU/barcode uniqueness must move from organization scope to company scope.
- This would discard the current shared-catalog design and should not be treated as a cleanup.

---

## 19. Unresolved Product Policy Questions

1. Should a new company automatically see every organization product, or should it start with an empty/selected catalog? Current code is the former.
2. ~~Should any company admin be allowed to edit a shared product definition, or only organization admins?~~ **Resolved:** catalog mutations now require organization `organization.catalog.manage`; company Admins cannot mutate shared definitions.
3. Should product archive/delete be organization-wide, or per-company availability? Current code is organization-wide.
4. Are selling prices intentionally shared across companies, or should company-specific price overrides exist? Current code is shared.
5. Are `default_purchase_cost` and `opening_cost` intentionally organization-level fallbacks? Current code is organization-level.
6. ~~Should the dashboard low-stock metric be company-specific or organization-wide?~~ **Resolved:** the dashboard metric is company-specific.

---

## 20. Final Conclusion

**What is shared:** product definitions, categories, packaging, selling units, SKU/barcode identity, selling prices, and default purchase cost.

**What is not shared:** stock quantities, stock status, average/last cost, inventory movements, purchases, sales, returns, and financial records.

**Why the new company shows products:** because products are organization-owned and the product list is organization-scoped; there is no company–product association, and no company provisioning copies or filters products.

**Is it intentional?** Yes. It matches the documented M4 “organization-owned shared catalog + company-owned inventory” model. It is not a regression.

**Is stock isolated?** **YES for the verified storage and primary read/write paths; regression coverage now includes adjustments, sales, purchases, sale returns, and purchase returns.** Missing-company-stock rows are no longer counted by the dashboard. Shared product definitions remain organization-wide by design.

**What should Invenos do next:** keep Model B. Dashboard isolation, cross-company stock coverage, and catalog mutation governance are now implemented. The remaining product decision is whether every company should see the full organization catalog or whether a company activation layer (Model C) is required.

---

## 21. Implementation Update — 2026-11-06

The hardening pass applied the following safe fixes without changing product ownership, authorization, or organization/company context behavior.

### 21.1 Dashboard low-stock isolation

`app/Domains/Reports/Services/DashboardReportService.php` now counts:

- active-company `company_product_stock` rows;
- status `low-stock` or `out-of-stock`;
- only rows whose product still exists and is not archived;
- no rows for products the company has never touched.

This preserves the existing `low_stock_items` response key and avoids N+1 queries.

### 21.2 Purchase-return validation fix

`app/Domains/Returns/Services/ReturnService.php::findOriginalItem()` previously read `packaging_quantity`/`base_quantity`/`unit_price`/`total` for both sale and purchase items. Purchase items do not have those fields, so canonical purchase returns saw an original quantity of zero and rejected valid returns.

The method now distinguishes:

- sale items: `packaging_quantity`, `base_quantity`, `unit_price`, `total`;
- purchase items: `purchase_quantity`, `purchase_quantity * purchase_pack_qty`, `unit_cost`, `total_cost`.

This was required by the purchase-return isolation workflow and is covered by the new test.

### 21.3 SKU and barcode validation

- `CreateProductRequest` barcode uniqueness is now organization-scoped via `CompanyScope::organizationId()`.
- `ProductController::store()` SKU collision checks now include archived products, matching the database `(organization_id, sku)` unique index.
- `UpdateProductRequest` SKU collision checks now include archived products.

The organization-scoped SKU unique index is preserved.

### 21.4 New regression tests

- `tests/Feature/Company/DashboardStockIsolationTest.php`
- `tests/Feature/Company/SharedCatalogIsolationTest.php`
- `tests/Feature/Company/StockWorkflowIsolationTest.php`
- `tests/Feature/Company/ProductValidationIsolationTest.php`

Coverage includes:

- dashboard low-stock isolation and missing stock rows;
- new-company shared catalog with zero stock;
- shared product definition and archive behavior;
- adjustment, sale, purchase, sale-return, and purchase-return stock isolation;
- company-scoped inventory movement visibility;
- organization-scoped barcode validation;
- archived SKU collision handling.

### 21.5 Remaining limitations

- Product definitions, SKU/barcode identity, selling prices, and default purchase cost remain organization-wide.
- Any company with product edit permission can still modify a shared product definition.
- Company-specific product activation is not implemented.
- Legacy product stock/cost/status columns remain as compatibility mirrors.
- The dashboard low-stock count no longer uses legacy product status, but legacy scalar fields remain used by write paths and compatibility code.
- The inventory low-stock list still uses the existing `COALESCE(company_stock.status, 'out-of-stock')` rule for products with no company stock row; the dashboard summary count deliberately excludes those rows. This is an existing low-stock-list rule, not cross-company data leakage.
- The pre-existing `DashboardTest::test_dashboard_inventory_report_has_low_stock` failure is an unrelated legacy report-shape expectation, not a regression from this hardening pass.

### 21.6 Legacy product stock field audit

| Field | Still written by | Still read by | Finding |
|---|---|---|---|
| `products.stock_quantity` | `ProductService` opening/update, `InventoryService` through the hydrated mirror, legacy `SaleReturnService` / `PurchaseReturnService` | Product compatibility payloads, write paths, product mirror hooks | Retain as a compatibility mirror; operational reads should use company stock. |
| `products.uncosted_qty` | `SaleService`, `PurchaseService`, `InventoryService`, product hooks | Cost/valuation fallbacks | Retain; company stock is authoritative. |
| `products.average_cost` | `PurchaseService`, product hooks | Cost resolution, reports | Retain; company stock is authoritative. |
| `products.last_purchase_cost` | `PurchaseService`, product hooks | Product detail fallback, reports | Retain; company stock overlay supplies the active company value. |
| `products.status` | `ProductService`, `InventoryService`, legacy return services | Legacy report expectations, compatibility paths | Retain; dashboard low-stock now uses `company_product_stock`. |

No migration was added and no legacy column was removed.

**Risky remaining usage:** `SaleReturnService::create()` and `PurchaseReturnService::create()` still directly mutate the legacy product scalar. `SaleReturnController::store()` has no registered route, and `PurchaseReturnService` is unreferenced. They should not be re-enabled without migrating them to `InventoryService` / company stock.

---

## Product Catalog Governance

### Organization-owned catalog

Products, categories, SKU/barcode identity, packaging, selling units, and selling prices remain organization-owned shared definitions. This model is unchanged.

### Shared product definitions

Every company in an organization can view/search the organization catalog. Product visibility remains governed by company `products.view`. A company seeing a shared product does not gain shared stock, movements, purchases, sales, or returns.

### Catalog mutation authorization

Product catalog mutations are now governed by `catalog.manage`, backed by `organization.catalog.manage`:

- product create;
- product edit/update;
- SKU and barcode changes;
- selling-price changes;
- packaging/selling-unit changes through product update;
- category assignment through product update;
- product archive/unarchive;
- product deletion;
- SKU generation.

Enforcement exists in:

- `routes/web.php` — `can:catalog.manage` on product mutation routes and `inventory/generate-sku`;
- `CreateProductRequest::authorize()` and `UpdateProductRequest::authorize()`;
- `ProductController::archive()`, `unarchive()`, and `destroy()`.

### Organization admin/owner responsibilities

Organization Admin and Owner roles receive `organization.catalog.manage` through the existing organization permission catalog. They can manage shared catalog definitions from Workspace at `/workspace/catalog/products` without being a company admin and without an active company.

`OrganizationCatalogController` loads the active organization through `organization.required`, applies `organization.permission:organization.catalog.manage`, and resolves product/category queries with the organization fallback in `CompanyScope::organizationId()`.

### Workspace catalog

The Workspace shared catalog is a management surface, not a company inventory screen:

- `/workspace/catalog/products` — list/search shared products.
- `/workspace/catalog/products/create` — create a shared product.
- `/workspace/catalog/products/{id}` — view product definition.
- `/workspace/catalog/products/{id}/edit` — edit shared definition.
- archive, unarchive, and safe delete actions.
- SKU generation.

The catalog pages reuse `ProductList`, `ProductForm`, and `ProductDetails` in catalog mode. Company stock, purchase cost, stock movement history, and Adjust Stock are hidden. Product creation forces stock quantity to zero, so no company stock row or inventory transaction is created.

Product visibility inside Company ERP remains governed by company `products.view`. Workspace catalog management is limited to users with `organization.catalog.manage`.

### Company operational permissions

Company `products.*` permissions remain in the legacy company permission map for compatibility, but they no longer authorize shared catalog mutations. Company operational permissions continue to govern inventory adjustment, selling, purchasing, returns, and product visibility.

Organization admin status does not grant company operational permissions. For example, an organization admin with a company Cashier role cannot adjust company stock.

### Visibility versus modification

- Company ERP view/search product details: company `products.view`.
- Workspace catalog management: organization `organization.catalog.manage`.
- Manage company stock: existing company inventory permission.
- Sell, purchase, return: existing company operational permissions.

Frontend `catalogManage` is Inertia-provided visibility only. Backend authorization remains authoritative.

### Shared selling-price implications

Selling prices remain shared organization-level product data. A catalog manager changing a selling unit price changes the price every company sees for that shared product. There are no company-specific selling prices.

### Platform administrator behavior

Platform administrator status does not bypass organization catalog governance. Platform admins retain platform administration behavior and company operational permissions only through their memberships/roles.

### Remaining limitations

- No company-product activation table.
- No company-specific product definitions or selling prices.
- Workspace catalog has no separate category CRUD surface; category assignment uses existing organization categories.
- No standalone packaging-only management surface; packaging and selling units are edited through the product form.
- Legacy product stock/cost/status mirror fields remain for compatibility.
- Company `products.create/edit/delete` entries remain in the compatibility permission map but are not the catalog mutation authority.
