# Staff UX Refinement — Implementation Plan

**Source:** `docs/audits/staff-ux-simplification-audit.md` (approved)
**Branch/HEAD at start:** `variation/clothing-erp` @ `661100d`
**Rule set:** preserve identity architecture, permissions, accounting semantics, payroll history and company isolation; no column drops; no historical rewrites.

## Stage map

| Stage | Scope | Primary files | DB |
|---|---|---|---|
| 1 | Staff form & listing simplification, login checkbox, salary on create, balance column | `Staff/Index.tsx`, `StaffController`, `StaffProfileRequest`, `StaffService`, `StaffProfile` relation, `StaffLedgerService::netBalances` | none |
| 2 | Staff profile page (Summary / Ledger / Attendance / Access / Details), compact ledger summary | `Staff/Show.tsx`, `StaffController@show` | none |
| 3 | Action-first ledger entry with a validated action map | `Staff/Show.tsx`, `StaffController@storeEntry`, `StaffLedgerEntry::ACTIONS`, `StaffLedgerService` | none |
| 4 | Terminology: Labour / Job Work / Work Commission / Sales Commission (display only) | Staff pages, commission labels, settings labels | none (stored values unchanged) |
| 5 | Payroll run detail, partial salary payment, salary card on profile | `PayrollService::payItem`, `PayrollController`, `Staff/Payroll.tsx`, `Staff/Show.tsx` | none |
| 6 | Attendance monthly summary on the profile | `StaffController@show`, `Staff/Show.tsx` | none |
| 7 | Settings rename to Login Accounts & Access, capability groups/labels, hide unused contact employee role | `Settings/categories.tsx`, `Company/Employees.tsx`, `EmployeeCapabilities.tsx`, `contacts/AddContact.tsx`, navigation | none |

## Regression tests planned
- Staff create without login, with a new login, linking an existing login, duplicate login rejection, company isolation.
- Ledger action mapping and invalid action rejection.
- Salary earned + partial payment; payroll item/ledger consistency; advance/return reconciliation; reversal.
- Attendance month summary.
- Existing contact and sales-commission suites.

## Status (final)

| Stage | Status |
|---|---|
| 1 Staff creation/listing | ✅ Complete |
| 2 Staff profile/ledger | ✅ Complete |
| 3 Action-first entry | ✅ Complete |
| 4 Terminology | ✅ Complete (display only) |
| 5 Payroll simplification | ✅ Complete for run detail + partial payment + profile salary card |
| 6 Attendance refinement | ✅ Complete (monthly summary on profile) |
| 7 Settings/access navigation | ✅ Complete (contact `employee` role was already hidden from the form) |

Completion report: `staff-ux-refinement-completion.md`. Full suite: 1151 tests, 1145 passed, 5 failed, 1 error (documented baseline).

## Risks
- Identity linking touches `users`/`company_user`/`staff_profiles`; every path stays inside the company and the unique keys remain the final guard.
- Payroll partial payment must update the item and the ledger in one transaction with one event key.
- Terminology changes are display-only; stored enum values stay unchanged.
- The working tree already contains uncommitted Phase 1–10 work; this plan only adds to it.
