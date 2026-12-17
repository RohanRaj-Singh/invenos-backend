# Invenos Master Remediation & Development Roadmap

**Status:** living document. Updated at every phase boundary.
**Branch at start:** `variation/clothing-erp` · **HEAD at start:** `661100d` ("App manifest, Reports and basic mobile responsive improvements")
**Date:** 2026-12-17
**Basis:** read-only architecture audit of the repository at the above HEAD (see completion reports below).

---

## 1. Existing Architecture Summary

Invenos is a modular Laravel monolith with an Inertia/React frontend.

| Layer | Implementation |
|---|---|
| Backend | Laravel 13.22, PHP 8.3+ (runtime 8.4) |
| Frontend | React 18, Inertia 2, TypeScript, Vite 8, Tailwind 3 |
| Database | MySQL/MariaDB (dev database `invenos_clothing`; tests use isolated `invenos_testing`) |
| Tenancy | `Organization` (tenant) → `Company` (operating entity = outlet). There is **no warehouse entity**; inter-company transfers treat a Company as a warehouse. |
| Context | `ResolveCompanyContext` middleware sets `CompanyContext`; models using `BelongsToCompany` get a global `company_id` scope that fails closed without context. |
| Authorization | Custom canonical permission catalog + two company role profiles (Admin, Salesman) + per-membership `permission_overrides` + `max_discount_pct`; organization roles; platform-admin gates backed by `platform_admins`. Spatie tables exist but are not the company authorization source. |
| Capabilities | `config/capabilities.php` + `CompanyCapabilityService` (profile defaults, dependencies, per-company overrides, cached). |
| Money | `financial_transactions` ledger (`direction`, `type`, `event_key`, `reversal_of_id`, `restoration_of_id`, `reversed_at`, polymorphic source). `CashLedgerService` is the cash view; `PartyLedgerService` derives party statements; `PartyBalance` maintains the `contacts.current_balance` cache. |
| Inventory | `InventoryService` is the single movement writer; per-company stock lives in `company_product_stock` while `products.*` keeps compatibility mirrors synchronised by a model hook. Weighted-average costing via `CostResolver`. |
| Lifecycle | `RecordLifecycleService` + registered policies (`ProductPolicy`, `ContactPolicy`, `SalePolicy`, `PurchasePolicy`); soft deletes, Recycle Bin, audit log. |
| Specialized | Stitching (orders, measurements, workflow events, ledger-backed payments, reports, printing), Warehouse production and transfers, Commissions, Expenses. Clinic was removed; its tables remain dormant. |
| Printing | `DocumentTypes` registry, per-company `print_profiles`, A4/A5/letter/thermal 58/80, DomPDF and browser print surfaces. |
| Backup | Encrypted archives, manifest/verification, restore runs with confirmation phrase, scheduled command. |

**Known architectural inconsistencies**

1. Dual stock state (`products.*` vs `company_product_stock.*`).
2. Dual return implementations (canonical `ReturnService` vs legacy `RET-`/`PRET-` sale documents).
3. Dual settings (global `settings` vs `company_settings`).
4. Dual permission surfaces (custom model, Spatie tables, platform gates, legacy nested map).
5. No outlet/warehouse dimension inside a company.
6. `contacts.current_balance`, `sales.outstanding_balance`, `purchase_bills.outstanding_balance` and `stitching_orders.paid_amount` are caches with several writers.

---

## 2. Current Implementation Status

Maturity scale: 0 absent · 1 scaffold · 2 partial · 3 implemented end-to-end · 4 production-hardened.

| Area | Level | State |
|---|---|---|
| Authentication, organizations, companies, products, printing, stitching | 4 | Complete workflows with extensive tests |
| Contacts, inventory, purchases, sales/POS, returns, payments, ledger, warehouse transfers, commissions, backup | 3 | Working end-to-end; lifecycle and reporting gaps documented |
| Dashboard, settings, capabilities, user accounts | 3 | Working; staff profile and HR absent |
| Expenses | 2 | Works; hard delete, no expense report |
| Reports | 2 | Broad but inconsistent (Day Book, P&L filters, legacy returns, missing pages) |
| Audit history | 2 | Lifecycle/auth/org events only; no field-level changes |
| Production & job costing | 2 | Warehouse production entries only; no job/BOM/WIP |
| Staff management, attendance, payroll | 0 | Not implemented |
| Clinic | 0 | Removed; tables dormant for data preservation |

**Baseline test result (executed 2026-12-17):** 1097 PHP tests, 1091 passed, 5 failed, 1 error. TypeScript clean. JS tests 100/100.

Baseline failures are pre-existing and documented in the audit:
- 2 failures caused by **uncommitted dashboard work** in the working tree (metric keys renamed `today_*` → `sales/returns/...` while tests still expect the old keys).
- 4 stale tests: root route now redirects to login; profile update now requires the current password; user deletion is now a soft delete; soft-deleting a sale no longer cascades sale items.

No baseline failure is a regression in a committed financial, isolation, stitching, returns or warehouse path.

---

## 3. Phase Dependencies

```
Phase 0 (baseline)
  └─ Phase 1 (financial lifecycle)         ← must be stable before any ledger feature
       └─ Phase 2 (reporting)
            └─ Phase 3 (route/page completeness)
                 └─ Phase 4 (identity + Staff foundation)
                      ├─ Phase 5 (staff ledger) ── Phase 6 (expenses)
                      ├─ Phase 8 (attendance/payroll)
                      └─ Phase 9 (audit) ── Phase 10 (performance/timezone)
                 └─ Phase 7 (production/job costing)  ← independent of HR; needs Phase 1
```

Hard dependencies:
- Phase 4 identity decision gates Phases 5, 8 and part of 7 (assignee/master attribution).
- Phase 1 ledger correctness gates every financial feature (5, 6, 7, 8, 9).
- Phase 2 reporting depends on Phase 1 semantics.
- Phase 3 is independent and cheap; it can run in parallel with 1-2 if needed.

---

## 4. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Production data may already contain duplicated restorations, drifted party balances or cross-company rows | Corrections could hide or compound existing errors | Run the read-only reconcile commands on a production copy before/after Phase 1; never auto-clean |
| Working tree contains uncommitted dashboard changes owned by the developer | Overwriting them loses work; tests already fail | Never revert/stash; touch only files in scope; report overlaps |
| Money columns use mixed decimal scales (legacy 12,0) | Rounding and reconciliation errors | Document; dedicated migration phase (10) with compatibility strategy |
| Identity decision (staff vs contact vs user) | Wrong choice duplicates identities and risks payroll | Document options, decide with business owner before Phase 5 |
| Cancellation/refund policy for custom orders is undecided | Phase 7 could invent policy | Keep extensible; document the decision required |
| Returns/receivables semantics may be a business choice | Phase 1 could encode the wrong policy | Implement the ledger-consistent rule (outstanding = total − paid − returned), document it |
| Large unbounded report queries | Slower as data grows | Phase 2/10 paginate and push aggregation to SQL |
| Dual stock state | Stock corruption when a write path skips hydration | Keep using `InventoryService`/`CompanyStockService`; never write product stock directly |
| Platform-only lifecycle access | Business owners cannot restore their own records | Documented; decision required in Phase 4/9 |

---

## 5. Recommended Implementation Sequence

1. Phase 1: financial lifecycle correctness (sale deletion after return, payment reversal guard, real row locks, invoice memo preservation, return → outstanding, idempotent reversal/restoration, contact restore).
2. Phase 2: reporting accuracy and consistency.
3. Phase 3: route/page integrity and hold-sale.
4. Phase 4: identity architecture decision + Staff foundation/navigation.
5. Phase 5: staff financial ledger.
6. Phase 6: expense improvements.
7. Phase 8: attendance/payroll foundation (after business rules).
8. Phase 7: custom-order production & job costing (can run after Phase 4 identity, in parallel with HR).
9. Phase 9: field-level audit trail.
10. Phase 10: performance, timezone, precision.

---

## 6. Files and Domains Likely to Be Affected

| Phase | Primary locations |
|---|---|
| 1 | `app/Policies/Lifecycle/*`, `app/Services/Lifecycle/*`, `app/Domains/Ledger/*`, `app/Domains/Payments/*`, `app/Domains/Returns/*`, `app/Domains/Sales/*`, `app/Http/Controllers/PaymentController.php`, `tests/Feature/{Ledger,Payments,Returns,Lifecycle}` |
| 2 | `app/Domains/Reports/*`, `app/Http/Controllers/ReportController.php`, `resources/js/Pages/reports/*`, `tests/Feature/Reports` |
| 3 | `app/Http/Controllers/{Inventory,Report}Controller.php`, `resources/js/Pages/*`, `resources/js/app.tsx`, `resources/js/Pages/pos/SaleBill.tsx` |
| 4 | `database/migrations/*staff*`, `app/Models/*`, `app/Domains/Company|Contacts|Users`, `app/Http/Controllers/*`, `routes/web.php`, `resources/js/Pages/Staff/*`, `resources/js/layouts/Sidebar.tsx`, tests |
| 5 | `app/Domains/Ledger`, `app/Domains/Payments`, new `app/Domains/Staff`, migrations, tests |
| 6 | `app/Domains/Expenses`, `app/Http/Controllers/ExpenseController.php`, `resources/js/Pages/expenses/*`, tests |
| 7 | `app/Domains/Stitching/*`, `app/Domains/Warehouse/*`, new job-cost tables, printing, tests |
| 8 | new attendance/payroll tables and services, Staff pages, tests |
| 9 | `app/Services/Lifecycle`, `app/Models/AuditLog.php`, migrations, listeners, tests |
| 10 | Reports, `config/app.php`, money migrations, POS, tests |

---

## 7. Testing Strategy

- Baseline first: run the full PHP suite, TypeScript and JS tests; record failures per phase and never weaken an existing test.
- Every corrected financial defect gets a regression test that fails before the fix and passes after.
- Company isolation is tested for every new model/route (`CompanyTestCase` helpers).
- Permission boundaries are tested at the HTTP layer (`RouteAuthorizationTest` pattern).
- Reversal/restoration cycles are tested at least twice (delete → restore → delete) plus idempotent retries.
- Reconciliation commands are run read-only on a production copy, never in-place.
- Migrations are tested against a restored copy; no production migration without explicit authorization.
- Playwright E2E is not run against the developer database; browser checks require an isolated instance.

---

## 8. Migration Considerations

- Never destructive: no table drops, no column drops, no data resets for customer installations.
- Staff/payroll/attendance tables are additive.
- Any change to money precision requires: audit of existing scales → new columns or a documented ALTER with backup → data verification → rollback artifact.
- Any backfill is idempotent, batched, and has a dry-run mode.
- All tenant tables carry `company_id`/`organization_id` where ownership exists; FK behaviour is chosen explicitly.
- Migrations must run on MySQL/MariaDB; avoid SQLite-only assumptions in tests (existing tests already run on MySQL).

---

## 9. Phase Completion Reports

### Phase 0 — Repository and System Baseline
- **Status:** completed.
- **What was done:** re-inspected branch/HEAD/working tree, architecture, routes, models, migrations, services, policies, tests and database state; compared with the previous audit; executed the full PHP suite, TypeScript and JS tests.
- **Files changed:** this document only.
- **Migrations:** none.
- **Tests executed:** `php artisan test`, `npx tsc --noEmit`, `npm test`.
- **Results:** 1097 PHP tests (1091 passed, 5 failed, 1 error), TypeScript clean, JS 100/100. Baseline failures classified above.
- **Known limitations:** MySQL server version not determinable from the repository; Playwright E2E not executed; production data not read.
- **Outstanding risks:** uncommitted dashboard changes; production data anomalies unverified.
- **Git branch / commit:** `variation/clothing-erp` @ `661100d` (unchanged).
- **Recommended next phase:** Phase 1.

### Phase 1 — Financial Integrity and Transaction Lifecycle
- **Status:** completed and verified (2026-12-17).
- **What was implemented:**
  1. Sale deletion is blocked while a non-reversed, non-cancelled return references the sale, and while `return_total > 0`.
  2. Payment reversal refuses compensating rows (`reversal_of_id`/`restoration_of_id`) and rows that already have a successor; the Payments list no longer shows reversal/restoration rows as ordinary payments.
  3. Row locking in `RecordLifecycleService` now executes (`lockForUpdate()->findOrFail`), and the lifecycle policy is re-checked under the lock.
  4. Sale/purchase deletion keeps the `invoice` ledger memo; restore recreates a memo only when absent, using a deterministic `event_key` (and a valid `method` value).
  5. Return completion/reversal maintains the original document's `return_total`, `outstanding_balance` and `payment_status`.
  6. Contact restore from the Recycle Bin works (`ContactPolicy` implements `Restorable`).
  7. `CashLedgerService::record()` is duplicate-safe on the unique event key; `reverse()` locks the row it inspects.
  8. `SaleService::restore()` delegates to the lifecycle service (no ledger bypass); return creation locks its source document, serializing with deletion/restoration.
- **Files changed:** `app/Policies/Lifecycle/{Contact,Sale,Purchase}Policy.php`, `app/Services/Lifecycle/RecordLifecycleService.php`, `app/Domains/Ledger/CashLedgerService.php`, `app/Domains/Payments/Services/PaymentService.php`, `app/Domains/Returns/Services/ReturnService.php`, `app/Domains/Sales/Services/SaleService.php`, `app/Http/Controllers/PaymentController.php`, plus `tests/Feature/Ledger/FinancialLifecycleIntegrityTest.php` and `tests/Feature/Returns/ReturnOutstandingTest.php`.
- **Migrations added or modified:** none.
- **Tests executed:** full PHP suite (`php artisan test`), targeted PHP suites (Ledger, Payments, Returns, Lifecycle, Sales, Purchases, Contacts, Warehouse), `npx tsc --noEmit`, `npm test`, and the four read-only reconciliation commands against `invenos_testing`.
- **Test results:**
  - Full PHP suite: **1106 tests, 1100 passed, 5 failed, 1 error, 6765 assertions**.
  - Baseline before Phase 1: 1097 tests, 1091 passed, 5 failed, 1 error. The 9 added tests are the new regression tests; they all pass. The same 5 failures and 1 error remain (classified below).
  - Targeted suites: **222/222 passed**, 967 assertions.
  - TypeScript: clean. JS tests: **100/100**.
  - Reconciliation commands: all four execute successfully; zero anomalies on the empty test schema.
- **Baseline failure classification (unchanged):**
  - `DashboardTest::test_dashboard_metrics_endpoint` and `SensitiveDataVisibilityTest::test_salesman_dashboard_excludes_company_financials` — caused by the pre-existing, uncommitted dashboard metric-key rename, not by Phase 1.
  - `Database\SalesTest::test_sale_cascade_deletes_items`, `ExampleTest::test_the_application_returns_a_successful_response`, `ProfileTest::test_profile_information_can_be_updated`, `ProfileTest::test_user_can_delete_their_account` — stale tests asserting behaviour that changed earlier (soft deletes, auth redirect, current-password requirement). Not weakened or removed.
  - One regression found during verification (`ProductLifecycleTest`, stale-instance restore) was fixed; the final suite is green for it.
- **Known limitations:**
  - The Day Book still lists `invoice` memos and reversal rows; that is Phase 2 scope. Keeping the memo on delete means a deleted sale's memo remains visible there until Phase 2 filters it.
  - Legacy `RET-`/`PRET-` return documents have no link to the original sale and cannot be protected by the new deletion guard.
  - Refund amount is still only validated against the return value, not against what the customer actually paid.
  - Reconciliation commands were verified to execute, not to validate production data.
- **Outstanding risks:**
  - True multi-process concurrency was reasoned about (row lock + re-check + unique event keys) but not stress-tested.
  - Existing production ledger anomalies (duplicate restorations, balance drift) may exist and must be reviewed with the read-only commands on a production copy.
  - `contacts.current_balance` remains a cache with several writers; `parties:reconcile` reports drift but does not correct it.
- **Git branch / commit:** `variation/clothing-erp` @ `661100d`; no commit was made. All Phase 1 changes remain uncommitted in the working tree for review, alongside the developer's pre-existing dashboard changes.
- **Recommended next phase:** Phase 2 (reporting accuracy). Phase 3 (route/page integrity) is small and could run before Phase 2 if desired.

### Phase 2 — Reporting Accuracy and Consistency
- **Status:** completed and verified (2026-12-17).
- **What was implemented:**
  1. Day Book: actual-cash event feed only (no `invoice` memos, no `OPENING` rows); reversal/restoration rows labelled; `total_money_in/out` now equal ledger cash instead of sale + receipt + memo.
  2. P&L: uses the shared sales query (date, contact, salesman, cashier, status, created-by and `sales.view_all` scope); legacy `RET-` credits included in returns; reversed commission payouts netted; bill-wise COGS resolved in two grouped queries instead of two per sale.
  3. Legacy `RET-`/`PRET-` documents: data-driven scopes on `Sale`/`PurchaseBill` (a document is a return credit only when no return document references it), used by the sales/purchase registers, dashboard, financial overview and balance sheet, and added to the returns totals. COGS is unchanged because legacy return items carry no cost snapshot.
  4. Low-stock dashboard count now uses the same population as the low-stock report (archived/deleted products excluded).
  5. Cash Flow: rows are labelled reversal/restoration and the summary exposes `reversal_in`/`reversal_out`; UI shows the kind and the reversal net.
  6. Stock report: closing stock is as of the period end (current stock minus later movements) and opening is derived from the exact period delta; `other_movements` keeps `opening + net = closing`; table valuation now excludes uncosted units like the summary; the valuation method label matches weighted-average costing.
  7. Balance sheet: the `balanced` flag is no longer a tautology (it is false when derived owner capital is negative), and `owner_capital_derived` is explicit.
  8. Sales and purchase register summaries use one aggregate query instead of loading every row twice.
- **Files changed:** `SalesReportService`, `PurchaseReportService`, `CogsReportService`, `DashboardReportService`, `FinancialReportService`, `DayBookReportService`, `InventoryReportService`, `CashLedgerService`, `Sale`, `PurchaseBill`, `CashFlowReport.tsx`.
- **Migrations:** none.
- **Tests executed:** full PHP suite, Reports suite, targeted Ledger/Payments/Returns/Sales/Reports/Company/Warehouse/Stitching-reports, TypeScript, JS tests.
- **Results:** full suite **1113 tests, 1107 passed, 5 failed, 1 error** (same baseline set); Reports 31/31; targeted 393/393; TypeScript clean; JS 100/100.
- **Known limitations:**
  - `per_page` still defaults to 0 (unbounded) for report screens. Changing it is a frontend contract change across 18 pages; deferred to Phase 10 with the performance work.
  - Cash-flow `total_in/out` remain gross; reversal rows are now labelled and totalled separately rather than netted away.
  - Legacy return COGS is not reversed (the legacy return lines have no cost snapshot).
- **Outstanding risks:** legacy documents whose prefix was reused for real invoices depend on the presence of a return document; a legacy return that somehow has a return record would be counted as a sale.
- **Git:** `variation/clothing-erp` @ `661100d`; no commit made.
- **Recommended next phase:** Phase 3.

### Phase 3 — Route, Page and Module Completeness
- **Status:** completed and verified (2026-12-17).
- **What was implemented:**
  1. Added the missing Inertia pages: `inventory/Movements`, `inventory/Valuation`, `reports/CustomerSales`, `reports/TopProducts` (real controller props, filters, empty states, authorization unchanged).
  2. `/inventory/low-stock` now redirects to the inventory list filtered by `status=low-stock` instead of rendering a duplicate missing page.
  3. POS hold-sale is no longer a one-way door: held sales are listed in a dialog and can be resumed or discarded, from the desktop payment panel and the mobile cart actions.
  4. Inventory navigation now exposes Stock Movements and Valuation.
  5. Verified every literal `Inertia::render` target has a page component. Four remain intentionally unreachable and are documented: `Auth/Register` (registration aborts), `Auth/VerifyEmail` (no verification route), `inventory/Overview` (method unrouted), `reports/FinancialReport` (method unrouted); `SettingsController::edit` is also unrouted.
- **Files changed:** `InventoryController` (low-stock redirect), `resources/js/Pages/inventory/{Movements,Valuation}.tsx`, `resources/js/Pages/reports/{CustomerSales,TopProducts}.tsx`, `resources/js/Pages/pos/SaleBill.tsx`, `resources/js/features/billing/MobileCartActions.tsx`, `resources/js/features/transactions/payment/PaymentPanel.tsx`, `resources/js/features/navigation/registry.ts`.
- **Migrations:** none.
- **Tests executed:** full PHP suite; targeted Reports/Inventory/Sales/Products; TypeScript; JS tests.
- **Results:** full suite **1113 tests, 1107 passed, 5 failed, 1 error** (same baseline set); targeted 168/168; TypeScript clean; JS 100/100.
- **Known limitations:** the newly created drill-down pages are not linked from every parent screen (the Sales report already shows the same data inline); Playwright browser checks were not run.
- **Outstanding risks:** no automated route→page guard exists yet; the manual scan is documented above and should be repeated when pages are added.
- **Git:** `variation/clothing-erp` @ `661100d`; no commit made.
- **Recommended next phase:** Phase 4 (identity architecture decision documented in `phase-4-identity-architecture.md`).

### Phase 4 — Identity Architecture and Staff Foundation
- **Status:** completed and verified (2026-12-17).
- **Architecture decision:** documented in `docs/implementation/phase-4-identity-architecture.md`. Contacts stay commercial parties, Users stay logins, and a new company-scoped `staff_profiles` workforce identity may link to a user, a contact, both, or neither. One human gets one profile per company, enforced by unique keys.
- **What was implemented:**
  1. Additive migration `2026_12_17_000001_create_staff_profiles_table.php` (no existing table changed).
  2. `StaffProfile` model (company-scoped, soft deletes, constants for categories/relationships/statuses).
  3. `StaffService` (search, create, update, delete; link validation against the active company; duplicate prevention).
  4. `StaffProfileRequest`, `StaffController` (index/store/update/destroy).
  5. Permissions `staff.view` and `staff.manage` in the catalog and the legacy nested map (Admin gets them; Salesman does not).
  6. Routes under `/staff` with company permission middleware.
  7. Staff navigation section (All Staff) plus a Staff screen to list, filter, create, edit and link staff.
  8. Six isolation/authorization tests.
- **Files changed:** migration, `StaffProfile`, `StaffService`, `StaffProfileRequest`, `StaffController`, `PermissionCatalog`, `CompanyRolePermissionMap`, `routes/web.php`, `navigation/registry.ts`, `Pages/Staff/Index.tsx`, `tests/Feature/Staff/StaffManagementTest.php`.
- **Database changes:** one new table, `staff_profiles` (now 74 tables). No backfill required; rollback drops only this table.
- **Tests executed:** full PHP suite, Staff suite, TypeScript.
- **Results:** full suite **1119 tests, 1113 passed, 5 failed, 1 error** (same baseline set); Staff 6/6; TypeScript clean.
- **Known limitations:** the screen has no attendance, payroll or ledger yet (Phases 5 and 8); no automatic backfill of existing company users into staff profiles; no Staff detail page (editing happens in the list dialog).
- **Outstanding decisions:** see section 8 of the identity document (external workers as contacts vs staff-only; salary recognition; multi-company display; owner withdrawals; attendance rules).
- **Security/isolation:** every query is company-scoped; linking a user requires active company membership; linking a contact from another company returns 404; a salesman is forbidden; a second company cannot edit the first company's staff.
- **Git:** `variation/clothing-erp` @ `661100d`; no commit made.
- **Recommended next phase:** Phase 5 (staff financial ledger), pending the identity/ledger decisions listed above.

### Phase 5 — Staff Financial Ledger
- **Status:** completed and verified (2026-12-17). Approved business defaults applied (external workers may link Contacts; salary recognised when earned; company-specific staff; owner withdrawals separate; no invented payroll deductions).
- **Architecture decision:** the party ledger is document-driven (sales/purchases/stitching) plus cash, so it cannot represent accrual staff obligations without a new derivation source. Therefore `staff_ledger_entries` is the authoritative staff subledger, while every staff cash movement remains a `financial_transactions` row (`source_type=staff`, `contact_id` deliberately null so commercial party ledgers are not corrupted). This is the documented extension required by the decision. The staff profile's optional `contact_id` remains an identity link.
- **What was implemented:**
  1. Additive migration `2026_12_17_000002_create_staff_ledger_entries_table.php` (classification, signed direction, cash link, reference, idempotent event key, reversal link).
  2. `StaffLedgerEntry` model and `StaffLedgerService`: `record`, `reverse`, `summary`, `statement`, `positionAsOf`, `expenseBetween`.
  3. Cash postings reuse `CashLedgerService` (payments/advances out, returned cash in) with one ledger row per entry.
  4. `StaffController@show/storeEntry/reverseEntry`, routes, and the `Staff/Show` ledger screen with entry form, running balance and reversal.
  5. Accrued staff cost is included once in P&L, Financial Overview and the balance sheet (retained earnings), with staff payable/advance as liabilities/assets. Settlement payments are never a second expense.
  6. Staff routes resolve explicitly under the company scope instead of implicit route binding (see risk below).
- **Files changed:** migration, `StaffLedgerEntry`, `StaffLedgerService`, `StaffController`, `Staff/Show.tsx`, `Staff/Index.tsx`, `routes/web.php`, `SalesReportService`, `FinancialReportService`, `tests/Feature/Staff/StaffLedgerTest.php`.
- **Database changes:** one new table, `staff_ledger_entries` (75 tables). Rollback drops only this table.
- **Tests executed:** full PHP suite, Staff suite, TypeScript.
- **Results:** full suite **1124 tests, 1118 passed, 5 failed, 1 error** (same baseline set); Staff 11/11; TypeScript clean.
- **Verified scenarios:** salary earned 50,000 then paid 30,000 leaves 20,000 outstanding and the expense stays 50,000 (no double count); advance 10,000 + approved expense 8,000 + returned cash 2,000 settles to zero with 8,000 expense; idempotent event keys; reversal restores balance and reverses cash; cross-company read/post returns 404.
- **Known limitations:**
  - Attendance, payroll runs/payslips, and owner withdrawals are not implemented (Phases 7/8 and a future owner-equity area).
  - Absence/late deductions are not applied (no business policy); they are documented as Phase 8 decisions.
  - Advances are settled through the net balance; there is no explicit per-expense advance application record.
  - Staff cash is not included in the contact party statement (documented extension above).
  - The ledger screen has no print/export yet.
- **Outstanding risks:**
  - Implicit route-model binding on company-scoped models runs before the company context middleware; existing bound routes should be audited (Phase 10).
  - Earned staff cost changes P&L net profit; existing users should be told the figure now includes accrued staff pay.
- **Security/isolation:** company-scoped queries, explicit resolution under the active company, cash rows carry the company, cross-company access is 404 in tests.
- **Git:** `variation/clothing-erp` @ `661100d`; no commit made.
- **Recommended next phase:** Phase 6 (expense management improvements).

### Phase 6 — Expense Management Improvements
- **Status:** completed and verified (2026-12-17).
- **What was implemented:**
  1. Expenses are now soft-deleted (`deleted_at`, `delete_reason`, `deleted_by`) instead of hard-deleted; the cash posting is reversed on delete.
  2. Restore re-applies exactly one cash posting with a deterministic event key; a second restore is a no-op and cannot duplicate cash.
  3. The expense list can show deleted expenses and restore them (desktop and mobile).
  4. Permissions: `expenses.edit` and `expenses.delete` are now real catalog permissions; edit/update use `expenses.edit`, delete/restore use `expenses.delete`.
  5. Expense report: period totals, by category and by payment method, with route, controller, page and navigation entry.
  6. Classification is documented and enforced in the report copy: general operating expenses only. Staff salary/production/commission/advances stay in the staff subledger; owner withdrawals are neither.
- **Files changed:** migration `2026_12_17_000003`, `Expense`, `ExpenseService`, `ExpenseController`, `PermissionCatalog`, `CompanyRolePermissionMap`, `routes/web.php`, `ExpenseList.tsx`, `ExpenseReport.tsx`, `navigation/registry.ts`, `ExpenseServiceTest`.
- **Database changes:** additive columns on `expenses` (soft-delete fields). No data removed; existing rows become active.
- **Tests executed:** full PHP suite, Expenses suite, TypeScript.
- **Results:** full suite **1126 tests, 1120 passed, 5 failed, 1 error** (same baseline set); Expenses 5/5; TypeScript clean.
- **Deferred with reasons (documented open decisions):**
  - Approval workflow: no approval authority or state machine has been agreed.
  - Receipt attachments: needs a storage policy and file-retention rules.
  - Recurring expenses: needs scheduling and generation rules.
  - Expense-party linkage: overlaps purchases/contacts and the staff subledger; identity decision needed.
- **Known limitations:** the delete reason is a fixed string; restore reposts the current expense amount (correct because edits reverse the old row); the report has no CSV/PDF export yet.
- **Outstanding risks:** `expenses.report` is company-scoped through the global scope only; expenses remain a cash `payout` with `contact_id = null`, so they are not part of any party statement (by design).
- **Security/isolation:** company global scope, route permission middleware, no cross-company access path.
- **Git:** `variation/clothing-erp` @ `661100d`; no commit made.
- **Recommended next phase:** Phase 7 (production & job costing).

### Phase 7 — Production & Job Costing for Custom Orders
- **Status:** completed and verified (2026-12-17) for the agreed scope. Cancellation/refund policy remains a documented business decision, as instructed.
- **Architecture decisions:**
  - Internal production data lives in new tables, never on `stitching_orders`, so customer receipts and printouts cannot expose costs, compensation or commission.
  - Staff work uses the Phase 5 staff subledger; cash uses the existing `financial_transactions` ledger. No new money store.
  - Expenses are costs once: approved (cash if the shop paid, staff credit if the worker paid). Master compensation is an order cost, and assignee commission is a cost only after approval; payments are settlements.
- **What was implemented:**
  1. `stitching_production_jobs` (one per order, assignee + master staff, agreed master compensation, status).
  2. `stitching_compensation_changes` (every agreed-amount change with old/new, reason and actor).
  3. `stitching_production_expenses` (category, amount, vendor, bill reference, submitter, settlement mode, approval, cash/staff-ledger links, idempotent event key).
  4. `stitching_commission_calculations` (basis, rate, base, amount, draft/approved/paid/void, staff-ledger link).
  5. `StitchingProductionService`: assignment, compensation history, expense approval, commission preview/approval/payment, order profitability, shop-paid expense reporting.
  6. `Stitching\ProductionController` and a dedicated Production & Cost screen, linked from the order page and gated by `stitching.manage_production`.
  7. Company-paid production costs are included once in P&L, Financial Overview and the balance sheet; worker-paid costs enter through the staff expense.
- **Files changed:** migration `2026_12_17_000004`, `StitchingProductionJob`, `StitchingCompensationChange`, `StitchingProductionExpense`, `StitchingCommissionCalculation`, `StitchingProductionService`, `Stitching\ProductionController`, `stitching/Production/Show.tsx`, `stitching/Orders/Show.tsx`, `routes/web.php`, `PermissionCatalog`, `CompanyRolePermissionMap`, `SalesReportService`, `FinancialReportService`, `tests/Feature/Stitching/StitchingProductionCostingTest.php`.
- **Database changes:** four new tables (79 total). Additive only.
- **Tests executed:** full PHP suite, Stitching + Staff + Expenses suites, Reports suite, production-costing suite, TypeScript.
- **Results:** full suite **1132 tests, 1126 passed, 5 failed, 1 error** (same baseline set); Stitching/Staff/Expenses 168/168; Reports + production costing 37/37; TypeScript clean.
- **Verified scenarios:** compensation history is never overwritten; a worker-paid expense offsets an advance (10,000 − 8,000 − 2,000 = 0) with 8,000 cost; a shop-paid expense posts exactly one cash payout and is included once in reports; commission bases (selling price, production cost, gross profit, manual) use order figures; a draft commission is not a payable, approval earns it and payment settles it; cross-company staff cannot be assigned.
- **Known limitations:**
  - Cancellation/refund policy is not implemented (business decision).
  - Master compensation is included in order profitability but is not accrued in company-level P&L until paid/decided.
  - One assignee and one master per order (as instructed); no multi-worker production.
  - Production expenses are order costs, not rows in the general `expenses` table, so the Expense Report does not list them.
  - Commission and compensation require the person to have a Staff profile.
- **Outstanding decisions:** cancellation and refund rules; master compensation recognition (accrual vs payment); whether production expenses should also appear in the general expense report; commission approval authority.
- **Security/isolation:** orders resolved under the active company; nested expense/commission ids resolved through their job; staff validated against the same company; customer printouts are unaffected because production data is in separate tables.
- **Git:** `variation/clothing-erp` @ `661100d`; no commit made.
- **Recommended next phase:** Phase 8 (attendance & payroll foundation) after the attendance/payroll rules are agreed; Phase 9/10 can proceed independently.

### Phase 8 — Attendance and Payroll Foundation
- **Status:** completed and verified (2026-12-17) for the approved foundation scope: record attendance and salary obligations, **no automatic deductions**.
- **What was implemented:**
  1. `staff_attendance` (one record per staff per day, status present/absent/leave/half_day/holiday, optional check-in/out, notes, recorder) with `StaffAttendance`, `AttendanceService` (mark/update, month summary) and an Attendance screen.
  2. `staff_salary_structures` (effective-dated monthly salary), `payroll_runs` (one per period, draft/approved/paid/void, totals) and `payroll_items` (salary earned, adjustments, deductions, net, paid, ledger links).
  3. `PayrollService`: salary configuration, draft run generation for active staff with a salary, approval that posts one staff-ledger earned entry per item, payment that posts one cash settlement per item.
  4. `PayrollController` and a Payroll screen (salary setup, run creation, approve/pay), plus Staff navigation entries for Attendance and Payroll.
  5. Salary earned is recognized no later than approval (a mid-period run is not posted into a future period) and flows into P&L through the existing staff expense.
- **Business rules applied:** salary is expensed when earned, payments only settle; deductions are stored but default to zero and are never auto-applied; advances are not auto-consumed; attendance status is a record, not a penalty.
- **Files changed:** migrations `2026_12_17_000005` and `2026_12_17_000006`, `StaffAttendance`, `StaffSalaryStructure`, `PayrollRun`, `PayrollItem`, `AttendanceService`, `PayrollService`, `Staff\AttendanceController`, `Staff\PayrollController`, `Staff/Attendance.tsx`, `Staff/Payroll.tsx`, `routes/web.php`, `navigation/registry.ts`, `StaffAttendanceTest`, `StaffPayrollTest`.
- **Database changes:** four new tables (83 total). Additive only.
- **Tests executed:** full PHP suite, Staff suite, TypeScript.
- **Results:** full suite **1138 tests, 1132 passed, 5 failed, 1 error** (same baseline set); Staff 17/17; TypeScript clean.
- **Known limitations:**
  - No proration: a run pays each staff member's full monthly salary for the period.
  - No attendance-based deductions, overtime, leave balance or shift rules.
  - No payslip document/printing; no bank file export.
  - Payroll run cannot be voided or edited after approval (append-only by design).
- **Outstanding business decisions:** salary period and proration rules; deduction policy; overtime/leave; whether advances should be auto-applied to payroll.
- **Security/isolation:** company-scoped tables and queries; staff validated within the company; run ids resolved under the active company; payroll actions require `staff.manage`.
- **Git:** `variation/clothing-erp` @ `661100d`; no commit made.
- **Recommended next phase:** Phase 9 (audit log and operational traceability).

### Phase 9 — Audit Log and Operational Traceability
- **Status:** completed and verified (2026-12-17).
- **What was implemented:**
  1. The existing `audit_logs` table was extended (not replaced): `company_id`, `changes` JSON and an indexed `request_id`.
  2. `AuditService::logChange()` records field-level old/new values and normalizes enums, dates and arrays; `requestId()` correlates every row written by one request.
  3. One `AuditObserver` (allowlist of sensitive fields per model) covers sales, sale items, purchases, expenses, stitching orders, financial transactions, staff ledger entries, payroll runs/items, production jobs, commission calculations, salary structures, return documents and production expenses.
  4. Financial postings are audited on creation; invoice memos are deliberately skipped; discounted/credit sales are audited as pricing decisions.
  5. Company-scoped Audit History at `/company/audit` (`audit.view`), with filters, change display and request ids. Platform audit remains separate under `/utilities`.
- **Files changed:** migration `2026_12_17_000007`, `AuditLog`, `AuditService`, `AuditObserver`, `AppServiceProvider`, `CompanyAuditController`, `routes/web.php`, `PermissionCatalog`, `CompanyRolePermissionMap`, `Company/AuditLog.tsx`, `navigation/registry.ts`, `tests/Feature/Audit/AuditTrailTest.php`.
- **Database changes:** additive columns on `audit_logs`; no data removed.
- **Tests executed:** full PHP suite, Audit suite, Returns suite, production-costing suite, TypeScript.
- **Results:** full suite **1143 tests, 1137 passed, 5 failed, 1 error** (same baseline set); Audit 5/5; affected targeted suites 25/25 and 24/24; TypeScript clean.
- **Known limitations:** the observer records authenticated actions only (console/seed operations are not attributed); audit history is read-only (no export or retention policy); some models are covered indirectly through their cash/staff postings rather than each document field; the changes payload is JSON, not a normalized change table.
- **Outstanding risks:** the observer adds one or more audit inserts per sensitive write; the JSON payload grows with the number of changed fields; audit data contains old values (including amounts) and must stay behind the permission gate.
- **Security/isolation:** `/company/audit` filters explicitly by the active company; a salesman is forbidden; platform-level audit is not exposed to company users.
- **Git:** `variation/clothing-erp` @ `661100d`; no commit made.
- **Recommended next phase:** Phase 10.

### Phase 10 — Performance, Timezone and Operational Hardening
- **Status:** **partially completed** (2026-12-17). It is not marked complete: several items need a migration/authorization or a frontend contract change.
- **Completed in this phase or earlier:**
  - P&L COGS N+1 replaced with two grouped queries; sales and purchase register summaries no longer load every row twice.
  - Dashboard month filters are sargable (`whereBetween` instead of `LIKE 'YYYY-MM%'`).
  - `sort_by` is whitelisted before reaching raw `orderBy()` in the sales and purchase registers.
  - POS hold-sale can be resumed (Phase 3).
  - Row locking and idempotency on financial paths (Phases 1, 5, 7).
  - Reversal/restoration rows are labelled in cash-flow output (Phase 2).
- **Assessed but deliberately not changed:**
  - **Timezone:** storage is UTC and document dates are business dates. Changing the global timezone is a broad, data-affecting change; the safe follow-up is an explicit display/business-date helper, not a config flip.
  - **Money precision:** legacy columns are scale 0. A migration needs a compatibility strategy and explicit authorization.
  - **Report pagination:** `per_page` defaults to 0 and 18 pages render client-side tables; changing the default is a frontend contract change that should be done page by page.
  - **Invoice-number collisions:** the number is generated before the transaction; a retry needs a controller-level loop or a per-company sequence. Not changed without a test that can force the race.
  - **Middleware order:** company-scoped implicit route binding runs before the company context middleware. A priority change affects every bound route and cannot be verified by the current tests (they run with global access). This is a documented P0 follow-up requiring a dedicated, isolated change.
- **Tests executed:** full PHP suite (final run after all changes).
- **Results:** **1143 tests, 1137 passed, 5 failed, 1 error** (same baseline set; zero regressions).
- **Remaining work:** the five items above plus report pagination and money-precision migration.
- **Git:** `variation/clothing-erp` @ `661100d`; no commit made.
- **Recommended next action:** schedule the middleware-order fix and the money-precision migration as dedicated, separately verified changes.
