# Invenos M4-B — Company-Scoped Read Isolation

**Status:** Implemented  
**Scope:** Read-side company/organization isolation for operational lists, detail/show routes, dashboards, reports, exports, and child-resource reads.  
**Not implemented in M4-B:** cross-company write validation, company-scoped unique replacement, company stock read/write refactor, full IDOR hardening, background-command company context, and frontend stale-data prevention.

---

## 1. Objective

M4-B makes operational reads obey the active company and the company's organization. A user with access to Company A must not list, open, print, export, or download Company B's operational records by ID.

The implementation uses a central scope rather than per-controller ad hoc filters:

- `App\Domains\Company\Services\CompanyScope`
- `App\Models\Concerns\BelongsToCompany`
- `App\Models\Concerns\BelongsToOrganization`

---

## 2. Design

### 2.1 Active context

`CompanyScope` reads `App\Domains\Company\CompanyContext`:

- `id()` — active company id.
- `organizationId()` — active company's organization id.
- `apply()` / `applyOrganization()` — add the appropriate predicate when a context exists.
- `find()` — company-scoped `findOrFail`.
- `requireId()` — fails with 403 when no company context is available.

Every HTTP route that touches operational data sits inside the existing `auth` + `company.required` group, so the context is resolved before the scope runs.

### 2.2 Company-owned models

`BelongsToCompany` adds:

- A global `company` scope that filters by the active company.
- A `creating` hook that stamps `company_id` from the active context when the caller did not supply one.
- Explicit helpers:
  - `Model::forCompany($companyId)`
  - `Model::findForCompany($id, $companyId = null)`

Applied to:

- `Contact`
- `Sale`
- `PurchaseBill`
- `Expense`
- `ReturnModel`
- `FinancialTransaction`
- `InventoryTransaction`
- `Consultation`
- `Prescription`
- `CompanyProductStock`

### 2.3 Organization-owned catalog models

`BelongsToOrganization` adds the equivalent `organization` scope, create-time `organization_id` stamping, and:

- `Model::forOrganization($organizationId)`
- `Model::findForOrganization($id, $organizationId = null)`

Applied to:

- `Product`
- `Category` (`product_categories`)
- `ExpenseCategory`
- `ReturnReason`

This keeps the shared catalog visible to every company in the organization while hiding another organization's catalog.

### 2.4 Child records

Child records inherit ownership through their parent:

- `sale_items` → `sales`
- `purchase_bill_items` → `purchase_bills`
- `return_items` → `returns`
- `prescription_items` / `prescription_images` → `prescriptions`

Read paths that load a child directly now validate through the parent. In particular, prescription image delete/download resolves the image through `whereHas('prescription')`, so an image id from another company returns 404.

### 2.5 Raw SQL

Eloquent scopes do not apply to query-builder SQL. Company/organization predicates were added explicitly to raw report queries:

- `SalesReportService` — top products and COGS.
- `FinancialReportService` — COGS, inventory valuation, balance-sheet COGS.
- `InventoryReportService` — return totals, top selling, most returned.
- `DayBookReportService` — COGS.

### 2.6 No-context behavior

The scope is intentionally inert when no active company exists. This preserves CLI/platform operations during M4-B. It is a transitional behavior, not the final boundary:

- User-facing operational routes are protected by `company.required`.
- Commands and platform utilities that operate across companies remain explicit M4-G work.
- M4-C will make write paths require a company context and validate cross-company references.

---

## 3. Covered Reads

| Area | Coverage |
| --- | --- |
| Sales list/show/print/PDF | Company scope via `Sale`; child items inherit |
| Purchases list/show/print | Company scope via `PurchaseBill` |
| Payments list/print | Company scope via `FinancialTransaction` |
| Returns list/show | Company scope via `ReturnModel` |
| Contacts list/show/ledger | Company scope via `Contact` and `FinancialTransaction` |
| Expenses list/show | Company scope via `Expense` + organization-scoped `ExpenseCategory` |
| Inventory list/movements/low stock/valuation | Organization scope via `Product`; company scope via `InventoryTransaction` |
| Product catalog | Organization scope via `Product` / `Category` |
| Clinic patients/visits/prescriptions | Company scope via `Contact`, `Consultation`, `Prescription` |
| Prescription image API | Parent prescription checked on index/store; direct image delete/download checked through `whereHas('prescription')` |
| Dashboard / dashboard metrics | Company scope on underlying operational models |
| Reports and CSV exports | Company scope on Eloquent report queries; explicit raw-SQL filters |
| Recycle bin / lifecycle reads | Company scope on scoped models |

---

## 4. Tests

Added `tests/Feature/Company/OperationalReadIsolationTest.php`:

1. Sales lists only the active company; another company's sale id returns 404.
2. Contacts and expenses are company-scoped; another company's ids return 404.
3. Inventory/product lists are organization-scoped.
4. Sales reports aggregate only the active company.

Test fixture support:

- `tests/TestCase.php` establishes a default company context for database-backed tests.
- `tests/Feature/Company/CompanyTestCase.php` clears it after deleting the default organization/company so company tests control context explicitly.

### Full suite

```
314 passed / 13 failed
```

The 13 failures are the same pre-existing failures recorded before M4-A/M4-B (architecture directory test, branding x2, dashboard report shape, database sale cascade, example route, profile x5, inventory report shape, insufficient-stock expected exception).

---

## 5. Remaining M4 Work

| Phase | Remaining work |
| --- | --- |
| M4-C | Validate ownership on create/update/delete; prevent cross-company contact, supplier, payment, return, and adjustment links; replace global uniques with company-scoped uniques |
| M4-D | Complete record-level IDOR hardening for print/PDF/download/report artifacts/recycle bin/platform utilities |
| M4-E | Move inventory balance and cost reads/writes from `products` scalar columns to `company_product_stock` |
| M4-F | Frontend company context and stale-data prevention on company switch |
| M4-G | Full isolation regression, command context, integrity checks, and final cleanup |
