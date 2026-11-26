# Company Inventory Onboarding Audit

**Status:** Fixed  
**Date:** 2026-11-17  
**Branch:** `variation/clothing-erp`

---

## 1. Initial problem

When a new company was created under an existing organization, its Inventory page showed the entire organization catalog. An organization with 1,097 products produced a new company with 1,097 inventory rows despite nobody adopting anything.

Expected: a new company starts with an empty operational inventory while the shared catalog stays available.

---

## 2. Root cause

Two automatic association mechanisms, plus organization-wide counting.

### 2.1 Company creation provisioned everything

`CompanyManagementController::store` called:

```php
app(CompanyProductProvisioningService::class)->provisionCompany($company);
```

`provisionCompany` bulk-inserted a `company_products` row for **every non-archived product in the organization**. A new company therefore arrived fully adopted.

### 2.2 Product creation provisioned every company

`Product::booted()` ran:

```php
app(CompanyProductProvisioningService::class)->provisionProduct($product);
```

`provisionProduct` inserted a `company_products` row for **every company in the organization**, so creating one catalog product adopted it everywhere.

### 2.3 Counts were organization-wide

`InventoryService::getOverview` used `Product::count()`, and `getValuation` used `Product::with(...)->get()`. Both counted the whole organization regardless of adoption. `getLowStock`, `InventoryReportService` and the dashboard's `low_stock_items` likewise joined company stock without requiring an association.

### 2.4 The `all` availability filter let everything through

`CompanyProductAvailabilityService::whereAvailability` returned the query unchanged for `status = 'all'`, so the inventory "All availability" filter could surface unadopted products even after the listing was otherwise scoped.

---

## 3. The fix

### 3.1 Removed automatic adoption

- Deleted the `provisionCompany` call from company creation.
- Deleted the `provisionProduct` call from `Product::created`.
- Removed `provisionProduct` from the service entirely; `provisionCompany`/`backfillAll` remain only for the historical one-time backfill command and migration.
- Added one intentional rule instead: creating a product while a company is active adopts it for **that** company only, via `CompanyProductAvailabilityService::setActive`. This keeps the "create a product from inside this shop" workflow working without leaking the product to sibling companies.

### 3.2 Made the inventory query adoption-aware

- `whereAvailability('all')` now requires `company_availability.id IS NOT NULL`, i.e. an actual adoption row.
- `getOverview`, `getLowStock`, `getValuation`, `InventoryReportService` (`lowStock`, `valuation`, `scopedProducts`) and the dashboard `low_stock_items` count now apply `applyAvailabilityScope($query, 'all')`.
- An empty company reports zero products and Rs 0 stock value.

### 3.3 Added secure import

- New `CompanyProductImportController` with `GET/POST /inventory/catalog`.
- New `CompanyProductAvailabilityService::adoptMany`: deduplicates ids, validates organization ownership, skips existing associations, and inserts with `insertOrIgnore` inside the caller's request. Returns `{added, already}`.
- Import never touches stock, purchases, movements, prices or activation state.

### 3.4 Frontend

- `inventory/CatalogImport.tsx`: server-paginated picker with search, category filter, per-page selection, "Select page", selected count, and disabled rows for already-adopted products.
- `ProductList.tsx`: meaningful empty state ("Your inventory is empty") with **Add Products** and, for catalog managers, **Create New Product**. The header now offers **Add Products** for users with `products.edit`; **New Product** appears only for catalog managers.

---

## 4. Root-cause trace (files)

| Area | File |
| --- | --- |
| Company creation hook | `app/Http/Controllers/CompanyManagementController.php` |
| Product creation hook | `app/Models/Product.php` |
| Provisioning service | `app/Domains/Company/Services/CompanyProductProvisioningService.php` |
| Availability semantics | `app/Domains/Company/Services/CompanyProductAvailabilityService.php` |
| Inventory queries | `app/Domains/Inventory/Services/InventoryService.php` |
| Report queries | `app/Domains/Reports/Services/InventoryReportService.php`, `DashboardReportService.php` |
| Import endpoints | `app/Http/Controllers/CompanyProductImportController.php`, `routes/web.php` |
| Inventory UI | `resources/js/Pages/inventory/ProductList.tsx`, `CatalogImport.tsx` |

---

## 5. Behavior after the fix

| Scenario | Before | After |
| --- | --- | --- |
| Create a company with 1,097 catalog products | 1,097 adopted | 0 adopted, 0 stock |
| Create an organization product | Adopted by every company | Adopted by none |
| Create a product from inside a company | Adopted by every company | Adopted by that company only |
| Inventory of an unadopted company | 1,097 products | empty state |
| Import 25 products | n/a | 25 adopted, zero stock |
| Import the same 25 again | n/a | `added: 0`, nothing changed |
| Import a foreign-organization product | n/a | rejected, nothing written |
| Dashboard / valuation of an empty company | organization totals | zero |
| Deactivate an adopted product | hidden from POS | hidden from POS, still visible in inventory |
| Existing companies | already adopted | unchanged |

---

## 6. Tests

New: `tests/Feature/Company/CompanyProductAdoptionTest.php` (7 tests)

- New company starts with empty inventory and zero value.
- Import adopts a product without duplicating definitions or creating stock.
- Import is idempotent and preserves deactivation.
- Bulk import ignores duplicate ids and rejects cross-organization products.
- Import requires `products.edit`.
- Company switching refreshes adoption and inventory.
- Inactive adopted product stays out of POS but remains in inventory.

Updated to the new policy:

- `CompanyProductAvailabilityTest` — new product is *not* auto-adopted; company creation starts empty; deactivation/availability tests adopt explicitly.
- `SharedCatalogIsolationTest` — new company sees nothing until it imports; shared definition still visible in the catalog picker.
- `CompanyStockIsolationTest`, `StockWorkflowIsolationTest`, `DashboardStockIsolationTest`, `OperationalReadIsolationTest`, `CompanySettingsTest`, `CompanySellingPriceTest`, `CheckoutIdempotencyTest`, `CheckoutReceiptTest`, `PaymentIntegrityTest` — fixtures adopt explicitly.
- `OrganizationCatalogTest` — catalog creation alone does not populate a company's inventory; importing does.

Full suite after the change: **434 passed, 13 failed** — the same 13 pre-existing baseline failures as before this milestone.

---

## 7. Remaining limitations

- **No "remove from company" flow.** Only import and activate/deactivate are supported, so stock and history can never be orphaned.
- **Frontend browser tests were not executed** for the import flow. Playwright is configured from the previous milestone; the specs for this flow were not run in this environment because the local dev database is missing the branch's pending `company_products` migration.
- **No select-all-across-pages.** Selection is per page plus a page-level "Select page" action, deliberately, to avoid loading the whole catalog.
- **Product composition is still out of scope** and unaffected by this milestone.
- **The historical backfill command still exists.** `company-products:backfill` adopts the whole organization catalog for existing companies. It is a manual recovery tool for pre-adoption data, not part of onboarding; do not run it on a per-company basis.
