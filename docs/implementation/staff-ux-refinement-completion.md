# Staff UX Refinement — Completion Report

**Source of truth:** `docs/audits/staff-ux-simplification-audit.md` (approved)
**Plan:** `docs/implementation/staff-ux-refinement-plan.md`
**Date:** 2026-12-18
**Branch:** `variation/clothing-erp` · **HEAD:** `661100d` · **No commit made.**

---

## 1. Screens simplified

| Screen | Before | After |
|---|---|---|
| Staff list (`/staff`) | Identity columns (category, relationship, contact), no salary/balance | Name + phone, designation, login badge, monthly salary, financial balance, status, Open/Edit; summary cards |
| Add/Edit staff | 11+ fields including category, relationship, contact link, user link | Name, phone, email, designation, monthly salary, login checkbox, joined on, status, notes (details collapsed) |
| Staff profile (`/staff/{id}`) | Ledger only, 4 top cards + six classification card groups | Tabs: Summary, Ledger, Attendance, Login Access (only when logged in), Details; six priority figures + compact breakdown |
| Record entry | Independent Type × Kind selects | One "What do you want to record?" action, conditional payment method, required purpose for earned amounts |
| Payroll (`/staff/payroll`) | Runs table without detail; full payment only | Runs link to a detail page; partial salary payments |
| Payroll run detail | Did not exist | Per-item earned/net/paid/outstanding/status with partial payment |
| Attendance | Standalone only | Standalone plus monthly summary on the staff profile |
| Settings | "Employees & Access" | "Login Accounts & Access" with clear purpose |
| Capabilities | New `staff.*`/`audit.*` keys appeared raw under "Other" | Named groups and human-readable fallback labels |

## 2. Fields removed from the primary UI
Category, relationship, link contact, staff code ("External ID"), CNIC, left on.
**All remain in the database and backend validation**, and an edit preserves them (the update service merges existing values for absent fields). No column was dropped.

## 3. Terminology changes (display only, stored values unchanged)
- Staff ledger: Production → **Labour / job work**; "Production commission" → **Work commission**; "Production expense" → **Job work expense**.
- Stitching internal job page: "Production & Costing" → **Job Work & Costing**; order button "Production & cost" → **Job work & cost**.
- Commission settings/utilities: **Sales Commissions**.
- Warehouse manufacturing keeps **Production**.
- The stored `entry_type = production` and all payroll/ledger keys are unchanged.

## 4. Backend changes
- `StaffProfile`: salary/attendance/ledger relations; `latestSalary()`; `isInternal()` now derives from a login link.
- `StaffService`: empty names rejected; `update()` preserves fields absent from the simplified form; search eager-loads salaries.
- `StaffLedgerService`: `netBalances()` (one grouped query), validation of the allowed action pairs.
- `StaffLedgerEntry`: `ACTIONS` map and `allowedPairs()`.
- `StaffController`: transactional create/update that links or creates a login through `UserProvisioningService`, saves salary through `PayrollService`, and blocks a manual salary payment that bypasses an approved payroll item.
- `StaffController@show`: salary, last payment, attendance month summary, login access and details.
- `PayrollService`: `payItem()` (partial payments, idempotent event keys), `payRun()` built on it, `refreshRunTotals()`.
- `PayrollController`: run detail and item payment endpoints.
- `Settings/categories.tsx`, `Company/Employees.tsx`, `Company/Utilities.tsx`, `Company/EmployeeCapabilities.tsx`: access wording, capability groups and labels.
- Navigation unchanged apart from labels; the Staff section already had All Staff, Attendance and Payroll.

## 5. Payroll improvements
- Run detail with per-item figures and status.
- Partial payments against a salary item: the ledger and the item are updated in one transaction with one event key per payment.
- Salary card on the profile: monthly salary, last payment, salary outstanding, advance outstanding, update salary, payroll link.
- A manual salary payment is refused while an approved payroll item exists, so the item can never show unpaid after cash was recorded.
- Deductions remain stored and zero; no absence/lateness policy is applied.

## 6. Database changes
**None.** No migration was added in this task. All existing tables and columns (including `staff_profiles.category/relationship/contact_id/staff_code/cnic/left_on`) remain.

## 7. Tests executed
| Suite | Result |
|---|---|
| Full PHP suite | **1151 tests, 1145 passed, 5 failed, 1 error** (6976 assertions) |
| Baseline before this task | 1143 tests, 1137 passed, 5 failed, 1 error |
| Staff suite | **23/23 passed** |
| TypeScript | clean |
| JS tests | 100/100 |

The 5 failures and 1 error are the documented baseline: two caused by the pre-existing uncommitted dashboard metric rename, four stale tests (auth redirect, current-password requirement, soft delete, item retention). **No regressions.**

New regression coverage: staff creation with a new login, staff creation without login plus salary, action mapping, invalid type/kind rejection, partial salary payment consistency, manual-payment bypass guard (plus the existing linking/duplicate/isolation/advance/reversal/attendance tests).

## 8. Remaining limitations
- No browser-based verification was possible; all UI findings are source-level and TypeScript-checked.
- Unlinking or re-pointing an existing login from the staff edit form is intentionally not offered (security); it is managed in Login Accounts & Access.
- Contact linkage is hidden and is not auto-linked; a staff member with a commercial identity must be linked through existing data/administration.
- Attendance does not feed payroll (by decision), and there is no payslip print/export.
- Payroll runs still pay a full monthly salary per item; proration is a business decision.
- Sales commission page titles were not all renamed; the settings/utility labels were.
- The Phase 10 items and the requested commit from the earlier instruction remain pending.

## 9. Git status
- Branch `variation/clothing-erp`, HEAD `661100d`.
- Modified/added for this task: Staff controllers/services/model, payroll service/controller/pages, settings/capability/navigation labels, Staff pages, and the Staff test files.
- Pre-existing uncommitted work (dashboard period change, build assets, earlier Phase 1–10 changes) is preserved untouched.
- **No commit was created**, because the current assignment is a scoped UX refinement and the earlier commit request was superseded; the tree is ready to commit on request.
