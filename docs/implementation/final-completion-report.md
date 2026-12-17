# Invenos Final Completion Report

**Date:** 2026-12-17
**Branch:** `variation/clothing-erp` · **HEAD:** `661100d` (no commits made during this work)
**Working tree:** all changes uncommitted for review, alongside the pre-existing developer dashboard changes.

---

## 1. Completed Phases

| Phase | Status |
|---|---|
| 0 — Repository & System Baseline | ✅ Complete |
| 1 — Financial Integrity & Transaction Lifecycle | ✅ Complete |
| 2 — Reporting Accuracy & Consistency | ✅ Complete |
| 3 — Route, Page & Module Completeness | ✅ Complete |
| 4 — Identity Architecture & Staff Foundation | ✅ Complete |
| 5 — Staff Financial Ledger | ✅ Complete |
| 6 — Expense Management Improvements | ✅ Complete |
| 7 — Production & Job Costing | ✅ Complete (cancellation policy documented as an open business decision) |
| 8 — Attendance & Payroll Foundation | ✅ Complete (foundation scope, no automatic deductions) |
| 9 — Audit Log & Operational Traceability | ✅ Complete |
| 10 — Performance, Timezone & Hardening | ◐ **Partial** — see section 11 |

## 2. Major Architectural Improvements
- Identity is now explicit: **Contacts = commercial parties, Users = logins, Staff = workforce** (`staff_profiles`), with one human never filed twice per company.
- A **staff subledger** (`staff_ledger_entries`) classifies earned/payable/advance/settlement while `financial_transactions` remains the single cash source of truth.
- Production & costing for stitching lives in separate tables (`stitching_production_*`), so customer-facing documents can never leak internal costs.
- One **audit writer** (`AuditService`) with field-level changes and request correlation, extended into the existing `audit_logs` table.
- Lifecycle operations now take **real row locks** and re-check policies under the lock.

## 3. New and Improved Business Capabilities
- Staff directory with internal employees and external workers, linked optionally to a login and/or contact.
- Staff financial history: salary, production pay, commission, advances, returned cash and settlements.
- Production expense approval (shop-paid vs worker-paid), master compensation history, assignee commission with approval, order profitability.
- Attendance recording and monthly payroll runs with salary obligations and cash payment.
- Company-scoped Audit History screen.

## 4. Database and Migration Changes (all additive)
| Migration | Change |
|---|---|
| `2026_12_17_000001` | `staff_profiles` |
| `2026_12_17_000002` | `staff_ledger_entries` |
| `2026_12_17_000003` | `expenses`: soft-delete columns |
| `2026_12_17_000004` | `stitching_production_jobs`, `stitching_compensation_changes`, `stitching_production_expenses`, `stitching_commission_calculations` |
| `2026_12_17_000005` | `staff_attendance` |
| `2026_12_17_000006` | `staff_salary_structures`, `payroll_runs`, `payroll_items` |
| `2026_12_17_000007` | `audit_logs`: `company_id`, `changes`, `request_id` |

No table, column or row was dropped. The schema grew from 73 to 83 tables. Production migration was **not** run.

## 5. Financial Integrity Improvements
- Sale deletion is blocked while a return references it (canonical return document or applied `return_total`).
- Compensating ledger rows can no longer be reversed as ordinary payments; reversal rows are no longer listed as payments.
- Invoice memos are preserved, and restoration is idempotent by event key.
- Return completion/reversal maintains the original sale/purchase outstanding balance and payment status.
- Cash postings are duplicate-safe under the unique event key and reverse under a row lock.
- Contact restoration works; `SaleService::restore()` no longer bypasses the lifecycle.

## 6. Staff and Production Capabilities
- Company-specific staff profiles, attendance, salary structures, payroll runs and salary payment.
- Worker advances, approved production expenses, returned cash and master compensation reconcile in the staff ledger.
- Commission is a payable only after approval; payment settles it.
- Order profitability = selling price − expenses − master compensation − approved commission.

## 7. Reporting Improvements
- Day Book money figures now come from the cash ledger (no invoice-memo/reversal inflation).
- P&L honours filters and the own-sales restriction; legacy `RET-`/`PRET-` documents are treated as return credits.
- Reversed commission payouts are netted; low-stock counts are consistent.
- Stock report shows stock as of the period end with reconciling opening/closing.
- Balance-sheet check is no longer tautological.
- Cash-flow output labels reversal/restoration rows.

## 8. Security and Company Isolation
- Every new table is company-scoped and every query goes through the company scope or `forCompany`.
- Staff and production routes validate linked people against the active company; cross-company ids return 404.
- Company Audit History is filtered by company and gated by `audit.view`; platform audit stays platform-admin only.
- Existing company isolation tests all pass; new isolation tests were added for staff, staff ledger, attendance and payroll.

## 9. Performance Improvements
- P&L COGS in two grouped queries instead of two per sale.
- Sales/purchase register summaries use one aggregate instead of loading all rows twice.
- Dashboard month filters use indexed date ranges.
- Sort parameters are whitelisted.

## 10. Final Test Results
- **PHP full suite: 1143 tests, 1137 passed, 5 failed, 1 error** (6936 assertions).
- Baseline before this work: 1097 tests, 1091 passed, 5 failed, 1 error. The 46 added tests are all new regression coverage; the same 5 failures and 1 error remain.
- **TypeScript:** clean. **JS tests:** 100/100.
- **Zero regressions** across the ten phases.

**Baseline non-passing tests (pre-existing, unchanged):**
1. `DashboardTest::test_dashboard_metrics_endpoint` and `SensitiveDataVisibilityTest::test_salesman_dashboard_excludes_company_financials` (error) — caused by the pre-existing uncommitted dashboard metric-key rename, preserved untouched.
2. `Database\SalesTest::test_sale_cascade_deletes_items`, `ExampleTest`, `ProfileTest::test_profile_information_can_be_updated`, `ProfileTest::test_user_can_delete_their_account` — stale tests asserting older behaviour (soft deletes, auth redirect, current-password requirement).

## 11. Remaining Limitations
- **Phase 10 is partial:** timezone policy, money precision, report pagination, invoice-number collision retry, and the middleware-priority route-binding risk are assessed but not changed. Each needs either a migration/authorization, a frontend contract change, or a dedicated unverifiable-in-tests fix.
- Cancellation/refund policy for custom orders is not implemented (business decision).
- Master compensation is not accrued in company P&L (only order profitability).
- Payroll has no proration, deductions, overtime or leave rules; no payslip printing.
- Staff cash is not in the contact party statement (documented extension decision).
- Production expenses are order costs, not rows in the general Expense Report.
- Audit history is read-only with no retention policy.
- Playwright E2E was not run (needs an isolated server/browser).
- Production data anomalies are unverified; the read-only commands (`invenos:ledger-audit`, `parties:reconcile`, `invenos:isolation-check`, `stock:reconcile`) should be run on a production copy.

## 12. Recommended Future Development
1. Fix middleware priority so company context resolves before route-model binding (P0, dedicated change with manual verification).
2. Money precision migration (scale 0 → 2/4) with a compatibility strategy and explicit authorization.
3. Server-side pagination for register reports, page by page.
4. Business timezone display helper (keep UTC storage).
5. Cancellation/refund policy for custom orders, then wire it into Phase 7.
6. Payroll deduction/overtime/leave rules and payslip documents.
Keep staff expenses in the staff ledger but cross-reference them from the general expense reporting.
7. Resolve the customer-return policy (outstanding reduction is implemented; credit balance is not).
8. Add a production-data reconciliation report and audit-log export/retention.
9. Owner/equity area (withdrawals only) if the business requests it.
