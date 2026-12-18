# Salary Management Simplification Audit (Option A: Payment-Based Tracking)

**Type:** read-only audit. No application code, migration, route, permission or database record was changed.
**Date:** 2026-12-18 · **Branch:** `variation/clothing-erp` · **HEAD:** `7b3173e`
**Decision under review:** Option A — salary is recorded when money is actually paid; the monthly salary is informational; no automatic monthly obligations.
**Evidence method:** execution-path trace through React/Inertia pages, controllers, services, models and migrations. No browser session was used, so UI findings are source-confirmed.

---

## 1. Current architecture and transaction flow

There are **two independent salary paths**, and neither creates an `expenses` row.

### Path A — direct salary payment (Staff profile → Ledger)
```
Staff/Show.tsx  action = "salary_paid"
  → POST /staff/{staff}/entries        (middleware: staff.view + staff.manage)
  → StaffController@storeEntry
      resolves action via StaffLedgerEntry::ACTIONS  => ['salary', 'paid']
      rejects earned entries without a description
      rejects salary/paid when an approved payroll item is still open
  → StaffLedgerService::record()  [DB::transaction]
      1. lock staff_profiles row (lockForUpdate)
      2. idempotency: staff_ledger_entries.event_key (unique per company)
      3. insert staff_ledger_entries (kind=paid, direction=debit)
      4. CashLedgerService::record() → insert financial_transactions
           type=payout, direction=out, source_type=staff, source_id=entry.id,
           event_key="staff-cash:{entry id}" (unique per company)
      5. update staff_ledger_entries.financial_transaction_id
```

### Path B — payroll run
```
Staff/Payroll.tsx → POST /staff/payroll/runs
  → PayrollController@storeRun → PayrollService::createRun
      reads staff_salary_structures (effective-dated monthly salary)
      creates payroll_runs (draft) + one payroll_items row per active staff with a salary
Staff/PayrollRun.tsx → POST /staff/payroll/runs/{run}/approve
  → PayrollService::approveRun
      locks run; posts one staff_ledger_entries row (kind=earned) per item
      event_key="payroll-earned:{item id}"; item.status=approved
Staff/PayrollRun.tsx → POST /staff/payroll/runs/{run}/items/{item}/pay
  → PayrollService::payItem
      locks run + item; validates amount <= net_payable - paid_amount
      posts staff_ledger_entries (kind=paid) event_key="payroll-paid:{item}:{n}"
      → CashLedgerService::record() creates the payout financial_transactions row
      updates item.paid_amount/status and run totals/status
```

### Where the monthly salary is used
`staff_salary_structures.monthly_salary` is read only by `PayrollService::salaryFor()` during `createRun()`. It is displayed on the staff profile and payroll page. **No scheduler or observer creates runs or obligations** (`routes/console.php` schedules only backups).

---

## 2. Relevant files, services, controllers, models and routes

| Layer | Files |
|---|---|
| UI | `resources/js/Pages/Staff/Index.tsx`, `Staff/Show.tsx`, `Staff/Payroll.tsx`, `Staff/PayrollRun.tsx`, `Staff/Attendance.tsx` |
| Controllers | `app/Http/Controllers/StaffController.php`, `Staff/PayrollController.php`, `Staff/AttendanceController.php`, `ExpenseController.php`, `PaymentController.php` |
| Services | `app/Domains/Staff/Services/StaffLedgerService.php`, `PayrollService.php`, `StaffService.php`, `AttendanceService.php`, `app/Domains/Ledger/CashLedgerService.php`, `app/Domains/Expenses/Services/ExpenseService.php` |
| Models | `StaffLedgerEntry`, `StaffProfile`, `StaffSalaryStructure`, `PayrollRun`, `PayrollItem`, `StaffAttendance`, `FinancialTransaction`, `Expense`, `ExpenseCategory` |
| Requests | `app/Http/Requests/Staff/StaffProfileRequest.php` |
| Routes | `routes/web.php` (`/staff`, `/staff/{staff}/entries`, `/staff/payroll*`, `/expenses*`) |
| Reports | `SalesReportService::profit()`, `FinancialReportService::overview()/balanceSheet()`, `DayBookReportService`, `ContactReportService` |

---

## 3. What already works

- **Direct salary payment without a payroll run:** yes. "Pay salary" posts a staff ledger entry and one cash payout.
- **Cash/bank effect:** yes, through `financial_transactions` (the `method` field records cash/card/transfer/easypaisa/jazzcash). Note: there are **no bank-account entities**; "cash/bank" is a payment-method label on one cash ledger, not separate account balances.
- **Multiple payments per month:** yes, each submit gets a new event key (and the same key is idempotent on retry).
- **Idempotency:** the client sends one `event_key` per submit; the staff entry and cash row are unique per company.
- **Reversal:** `StaffLedgerService::reverse()` writes a compensating staff entry and reverses the linked cash row; no delete/edit exists.
- **Company isolation and permissions:** staff is resolved under the active company, cash rows get the company from context, and entries require `staff.manage`.
- **Payroll history:** runs/items reference the staff ledger entries that implemented them, so historical salary is traceable.
- **No automatic monthly obligations:** nothing generates salary without a user action.
- **Partial payroll payment:** implemented on the run detail (`payItem`), with the item and ledger updated in one transaction.

---

## 4. What is unnecessarily complex for Option A

- **Payroll runs as the primary way to pay salary.** Under Option A the owner pays salary directly; drafts, approval and run items are overhead for a routine payment.
- **Two simultaneous sources of salary expense:** `Expense` documents and the earned staff ledger are both treated as cost (`SalesReportService::profit()` adds `Expense` totals **and** `StaffLedgerService::expenseBetween`). Option A would add a third if salary payments also create expenses.
- **"Salary outstanding" on the profile** is earned − paid. Under Option A there is no earned obligation, so this card is misleading.
- **Type × kind vocabulary** is already hidden behind actions; the remaining "salary earned" action is an accrual concept Option A does not want by default.

---

## 5. Missing functionality for Option A

1. A salary payment does **not** create an `expenses` row, so it is absent from the Expense list and the Expense Report.
2. No link exists between a salary payment and an expense (and `expenses` has no `financial_transaction_id`).
3. Only the **last** salary payment is shown; the last three are not.
4. The "Salaries" expense category exists only if `DatabaseSeeder` ran (`Salaries` is seeded); it is not guaranteed in existing installations.
- Salary payments are not distinguishable as "Salaries" in any expense report.

---

## 6. Financial integrity risks

| Risk | Detail |
|---|---|
| **Duplicate cash if expenses are added naively** | `ExpenseService::create()` posts its own payout. If a salary payment keeps its staff payout and also creates an expense, cash is reduced twice for one payment. |
| **Double-counted expense in P&L** | If salary payments become expense rows while `StaffLedgerService::expenseBetween` (earned) stays in the P&L, the same salary is expensed twice. |
| **Payroll payout reversed outside payroll** | A payroll salary payout is a `payout` row with `source_type=staff`. The Payments page only blocks stitching and compensating rows, so it can be reversed while the payroll item stays "paid". |
| **Two paths, two histories** | A direct payment and a payroll item payment of the same month are not reconciled against each other (the guard only blocks manual payment when an approved item exists). |
| **Earned vs paid mismatch** | The profile's outstanding salary uses accrual while Option A is cash-based. |
| **No expense link** | Expense cannot prove which salary payment it represents. |

---

## 7. Recommended minimal changes (not implemented)

1. **One atomic "Pay Salary" action** on the staff profile that, in a single `DB::transaction`:
   - ensures the `Salaries` expense category exists (`firstOrCreate` by organization name);
   - creates the `Expense` through `ExpenseService` (this posts the single payout FT);
   - creates the `staff_ledger_entries` row (`salary`/`paid`) and stores the **same** `financial_transaction_id`, with `StaffLedgerService::record()` extended by an optional existing cash transaction so it does **not** post a second payout;
   - returns both records.
   No new salary table is needed: `staff_ledger_entries.financial_transaction_id` already links them, and the expense number can be the shared reference.
2. **Last three salary payments:** one query on `staff_ledger_entries` (`entry_type=salary`, `kind=paid`, not a reversal, order by date/id desc, limit 3) passed to the profile.
3. **Make the monthly salary reference-only:** keep `staff_salary_structures` for display and payroll history, but stop treating "Create payroll run" as the normal path (optionally hide it or label it "Advanced / historical"). Do **not** delete payroll tables or records.
4. **Remove the earned staff expense from the P&L** once salary payments are expenses (or count only earned entries that have no linked expense), so each salary costs once.
5. **Relabel "Salary outstanding"** as informational or remove it; keep "Advance outstanding" and "Net balance".
6. **Guard the payroll payout in `PaymentController`** against reversal from the generic Payments page, like stitching.
7. No schema change is strictly required. If a durable expense↔ledger link is preferred over the shared FT id, one nullable `expenses.financial_transaction_id` column would be the smallest alternative; document it before adding.

---

## 8. Existing records and functionality that must be preserved

- `payroll_runs`, `payroll_items` and their ledger links (history must stay readable and payable).
- `staff_ledger_entries` of every kind, including earned entries created by past payroll approvals.
- `financial_transactions` rows and their reversal chains.
- `staff_salary_structures` history (effective dates).
- Existing `expenses` rows and categories.
- The staff profile's advances, net balance and statement.
- Company isolation, permissions and the payroll partial-payment path.

---

## 9. Suggested implementation sequence

1. Extend `StaffLedgerService::record()` to accept an existing cash `financial_transaction_id` (no cash post when present) and test it.
2. Add the atomic Pay Salary action (Expense + ledger + one cash row) with an idempotency key.
3. Add the last-three query and UI on the profile.
4. Relabel/remove the accrual-only cards; keep advances and net balance.
5. Adjust P&L/overview staff expense to avoid double counting.
6. Guard payroll payouts from generic reversal.
7. Keep payroll runs available as optional/advanced; no data deletion.
8. Regression pass on staff, expenses, payments, payroll and reports.

---

## 10. Tests required before implementation

- Paying salary creates exactly **one** `financial_transactions` payout, one `staff_ledger_entries` paid row and one `expenses` row in the Salaries category.
- The cash ledger closing balance moves once (not twice).
- A retried request with the same idempotency key creates nothing new.
- Three salary payments in one month all appear and the last three are returned in order.
- Monthly salary changes do not create any obligation or ledger entry.
- Payroll historical approval/payment still works and is not double counted against direct payments.
- P&L staff expense equals payments once (not earned + payments).
- Reversing a salary payment keeps expense, ledger and cash consistent (or is blocked).
- Cross-company access (staff, expense, ledger) is 404/403.
- Salesman without `staff.manage` is forbidden.

---

## Comparison table

| Requirement | Current implementation | Gap | Recommended action |
|---|---|---|---|
| Direct salary payment | Works via staff ledger action "Pay salary" | Does not create an expense | Add atomic Expense + ledger flow |
| Default salary reference | Displayed on profile and payroll; used by `createRun` | Can trigger obligations when a run is created | Mark reference-only; runs optional |
| Last three salary payments | Only the single last payment | No 3-payment history | One query + profile list |
| Multiple payments per month | Allowed (unique event keys) | Not displayed together | Covered by the 3-payment list |
| Salary expense category | `Salaries` only if seeded | Not guaranteed; not used by salary | Ensure category exists; use it |
| Cash/bank integration | One payout FT, method label | No bank-account entities | Accept method as the account indicator for now |
| Staff ledger integration | Yes | Expense not linked to ledger | Share the FT id |
| Payroll approval workflow | Full draft/approve/partial-pay | Too heavy for routine salary | Keep as optional/historical |
| Automatic monthly obligations | None scheduled | `createRun` generates on demand | Do not auto-run; make optional |
| Historical payroll preservation | Runs/items linked to ledger | Must not be deleted | Keep read-only history |

---

## Concise recommendation

Use the staff ledger as the payment record and the existing expense module as the accounting record, with **one shared cash posting**. Concretely: a single transactional "Pay Salary" action creates the `Expense` (Salaries category) and the `staff_ledger_entries` paid row linked to the expense's payout, without a second cash movement. Show the last three salary payments from the ledger, treat the monthly salary as a display reference, keep payroll runs as optional history, and remove the earned-staff accrual from the P&L so salary is expensed exactly once. This needs no new salary table and no changes to existing records.
