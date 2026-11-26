# Product Management, Inventory Filters & Single-Workspace Audit

**Status:** Implemented  
**Date:** 2026-11-17  
**Branch:** `variation/clothing-erp`

---

## 1. Initial problem

Three separate issues:

1. The Inventory page offered a single "Add Product" action, and there was no way to bring products in from a spreadsheet. Product data could only be created one form at a time, and there was no export at all.
2. Inventory filters mixed two different questions — *how much stock is there* and *is this product active for this company* — under overlapping labels ("Available", "Active", "All availability"), and offered no "not tracked" state.
3. The Workspace exposed the internal `Organization` concept to users (organization switcher, "business group" copy, a choose-a-group page), even though the intended experience is one business containing several companies.

---

## 2. Root cause

### 2.1 No spreadsheet layer

`ExportService::excel()` imported `PhpOffice\PhpSpreadsheet`, but the package was absent from `composer.json`, `composer.lock` and `vendor/`. Any XLSX export path (the stock summary) would fatal. There was no reader at all.

### 2.2 Filters modelled two dimensions as one

`ProductFilters.tsx` rendered availability chips (`Available` / `Inactive` / `All availability`) directly beside archive chips (`Active` / `Archived`). Both read as "active", while stock status was a third, unlabelled row. `track_inventory = false` products fell into `out-of-stock` because their stock is zero, with no way to isolate them.

### 2.3 Organization leaked into UI

- `WorkspaceLayout` rendered an organization `<select>`.
- `Workspace/Index` had a "choose a business group" branch.
- Copy said "business group".
- `OrganizationSwitchController` and `OrganizationResolver::adminOrganizations` exist purely to support that UI.

Registration is deliberately invitation-only (`routes/auth.php` returns 403), so there was no signup path to auto-provision.

---

## 3. What changed

### 3.1 Spreadsheet import

- Added `phpoffice/phpspreadsheet` (`^5.11`). This also repaired the previously broken XLSX report export.
- New `ProductSpreadsheetService`: reads XLSX/XLS/CSV, auto-detects column mapping, validates rows, imports through `ProductService::create()`.
- New 6-step wizard under `/inventory/import`, with a session-held UUID token — no new table.
- New `ProductExportController` (+ `GET /inventory/export.csv`, `GET /inventory/import-template.csv`).
- Fixed `ExportService::csv()` returning `Illuminate\Http\Response` while Laravel's `response()->stream()` yields `StreamedResponse`. That type error broke **all** existing CSV report exports, not just the new one.

### 3.2 Filters

- `InventoryService::search()` gained `status = not-tracked` (`products.track_inventory = false`) and now requires `track_inventory = true` for the other stock statuses.
- `ProductFilters` rebuilt into **Stock** (All / In Stock / Low Stock / Out of Stock / Not Tracked) and **Status** (All / Active / Inactive) as primary groups, with Category / Archive / Detail behind an Advanced toggle.

### 3.3 Workspace

- Removed the organization switcher and its state from `WorkspaceLayout`.
- `Workspace/Index` lists companies only; the empty state is "Add your first company".
- Tabs renamed to Companies / Team / Activity.
- Copy changed from "business group" to "business" across Workspace and Organization pages.
- `/organization/select` and `/organization/switch` stay routed for the backend contract and existing tests; nothing in the UI links to them.

No database changes. `organizations`, `company_products`, `CompanyScope`, middleware, permissions and isolation are untouched.

---

## 4. Authorization

| Action | Requirement |
| --- | --- |
| Spreadsheet import wizard (all steps) | `organization.catalog.manage` |
| Import from catalog, export, template | `products.edit` |
| View inventory / catalog picker | `inventory.view` |

Company context comes from `CompanyContext` server-side; no company or organization id is accepted from the request.

---

## 5. Tests added

| Suite | Coverage |
| --- | --- |
| `ProductSpreadsheetServiceTest` (8) | CSV/XLSX read, mapping detection, row cap, required/duplicate/invalid validation, import creates only valid rows, adopts into active company only, operator skips |
| `ProductImportControllerTest` (6) | Wizard permission, bad file type, upload→preview, expired token, confirm imports into acting company only, template headers |
| `ProductExportTest` (5) | CSV columns, company isolation, search filter, selected subset, permission |
| `InventoryStatusFilterTest` (5) | Each stock status, `not-tracked` isolation, stock × product status, unadopted exclusion, pagination totals |
| `WorkspaceTerminologyTest` (3) | Companies listed, no switcher copy, `/organization/select` compatibility |

Full suite: **461 passed / 13 failed**. The 13 failures are the same pre-existing baseline (architecture directory, branding ×2, dashboard report shape, database sale cascade, example route, profile ×5, reports inventory shape, sales insufficient-stock).

### Browser tests — actually executed

Against a local server on the migrated `invenos_testing` database:

```
product-import-wizard.spec.ts ......... 4 passed
product-category.spec.ts .............. 1 passed, 1 skipped (no seeded product)
company-onboarding.spec.ts ............ 1 passed, 1 skipped (no unadopted catalog product)
pos-checkout / payment ................ skipped (no seeded sellable product)
```

`npm run build` passes.

---

## 6. Remaining limitations

- **Import never updates existing products.** Rows whose SKU/barcode already exist are skipped and reported. No overwrite/update mode is implemented.
- **Registration stays invitation-only.** Auto-provisioning a workspace on signup was explicitly not requested; the single-business experience is achieved without it.
- **A user who belongs to two organizations can no longer switch between them from the UI.** That is the requested product decision; the route remains for support/platform use.
- **Selection-based export uses page filters plus `ids[]`.** There is no cross-page "select all" concept in the inventory table yet.
- **The completeness filter remains client-side** and therefore page-scoped; it is labelled accordingly rather than pretending to filter the whole dataset.
- **`composer dump-autoload` reports pre-existing PSR-4 warnings** for `app/Domains/Contracts/ServiceContracts.php`, `ExpenseService` and `UserService`. These predate this work and were left alone.
