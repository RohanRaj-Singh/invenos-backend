# Commission Lifecycle, Accounting & Operations

**Status:** Implemented. This document defines the commission policy now enforced by the commission domain and financial reports.

## 1. Commission basis

- Eligible sale base: `max(0, grand_total - return_total)`.
- Discounts are already reflected in `grand_total`.
- Partial returns reduce the base; a fully returned sale has zero eligible base.
- Percentage commission: `base × rate / 100`.
- Fixed commission: one fixed amount per eligible sale while its net base is positive.
- Recipient: `salesman_id`. `cashier_id` and `created_by` remain processing/audit attribution.
- Credit sales are commissionable on the sale value; commission is not deferred until payment.
- Profit-based and tiered commissions are not implemented.

Rules are employee-specific and date-effective. The applicable rule is resolved from the sale date. There is no per-calculation rule selector, so historical calculations cannot be assigned an arbitrary rate.

## 2. Rule integrity

- Percentage rates must be between 0 and 100; fixed rates must be non-negative.
- Active rules for the same employee cannot overlap.
- A rule is ended rather than rewritten. Historical entries snapshot `rule_id`, `rate_type`, `rate`, `base_amount` and `commission_amount`.
- Rule changes never rewrite finalized or paid calculations.
- Future-dated rules may be ended; editing historical rules is not supported.

## 3. Calculation lifecycle

```text
Preview
  → read-only, no records
  → resolves the rule by sale date
  → nets returns and discounts
  → shows excluded sales and reasons

Finalize
  → creates commission_calculations + commission_entries
  → status draft (or approved when approval is disabled)
  → no Expense row, no cash movement

Approve
  → status approved
  → commission expense and payable exist through the commission records
  → no cash movement

Pay
  → one idempotent payout FinancialTransaction
  → settles approved commission payable
  → no second expense
```

- One employee/period can have one active finalized calculation.
- A draft can be explicitly superseded; the old draft becomes `void` and the new calculation records `supersedes_id`.
- Approved or paid calculations cannot be silently superseded. Use void (before payment) or adjustments (after payment).
- A paid calculation is immutable; corrections are adjustments.
- Void requires a reason. Paid calculations cannot be voided.

## 4. Accounting policy

Commission is recognized on **approval** (or finalization when approval is disabled), not on payout:

| Event | Expense | Commission payable | Cash/bank |
| --- | ---: | ---: | ---: |
| Sale completed | 0 | 0 | Normal sale accounting |
| Preview / draft | 0 | 0 | 0 |
| Approved | Increase | Increase | 0 |
| Paid | No additional expense | Decrease | Payout out |
| Adjustment before payment | Adjust obligation | Adjust payable | 0 |
| Adjustment after payment | Carry to future settlement | Adjust payable/recoverable | Only when settled |
| Void before approval | 0 | 0 | 0 |

Implementation uses `CommissionAccountingService` and the existing commission records. It does **not** create Expense rows, a parallel commission ledger, or double-entry accounting. The existing single-entry `FinancialTransaction` ledger remains the cash movement source.

Adjustments carry `recognized_at`: an adjustment created while its calculation is still a draft has no accounting effect; approval sets its recognition time. This prevents a draft adjustment from appearing in an earlier financial period, and keeps adjustments created after approval in their own period.

Reporting treatment:

- **Profit & Loss:** distinct `Commission Expense`, included exactly once in net profit.
- **Financial Overview:** separate operating expenses, commission expense, total costs, net profit, commission payable.
- **Cash Flow:** actual commission payouts only; unpaid commission is not cash.
- **Balance Sheet:** commission payable for approved-unpaid net commission; retained earnings include recognized commission expense.
- **Expense list:** commission remains a separate domain, not a duplicate Expense record.

## 5. Payout and adjustment settlement

At payout, the service calculates:

```text
gross commission
+ remaining unsettled adjustments on this calculation
+ remaining unsettled adjustments carried from paid calculations
```

- `settled_amount` tracks how much of each signed adjustment has been applied.
- If the net is zero or positive, every remaining adjustment is applied and the net is paid.
- If the net is negative, the payout is zero and only the negative adjustment amount needed to offset this calculation’s gross is applied. The unpaid remainder stays pending and is carried into the next payout.
- A positive adjustment stays pending when the current payout is zero; it is not consumed by a zero payout.
- An adjustment becomes fully settled only when `settled_amount` equals `amount`; then `settled_at` is set.
- Each application records `settled_by` and `settled_with_calculation_id`.
- The payout uses the net amount and is recorded once with `commission-payout:{calculation_id}` idempotency.
- An adjustment cannot be settled twice.
- Paid amounts are never rewritten.

## 6. Returns, cancellations and restores

When a completed sale return changes `sales.return_total`, `ReturnService` calls `CommissionService::syncSaleCommission()`.

- Future previews use the updated net base automatically.
- Existing calculations receive one auditable adjustment per return event.
- The adjustment is the delta between the snapshotted commission and the commission at the current net base.
- Duplicate source events do not create duplicate adjustments.
- Full return produces a zero target commission; partial return reduces it proportionately for percentage rules, while a fixed rule remains until the sale is fully returned.
- Reversing a return creates a compensating positive adjustment.
- Deleting a sale creates a cancellation adjustment; restoring the sale creates a compensating restoration adjustment.
- Permanent deletion of a sale with commission history is blocked.

## 7. Historical accounting cutover

Before this change, commission was recognized only when paid. After deployment, reports derive commission expense from approved calculations (`approved_at`) and adjustments from their creation date.

- Historical paid commission and payout transactions are preserved.
- Old payout transactions are not recognized again as new expenses.
- Historical reports may differ from earlier payout-based presentations; no data is rewritten.
- A paid calculation contributes to expense in the period it was approved and to cash flow on its payout date.
- An adjustment contributes to expense in the period it was created.
- If the business wants a strict effective-date cutover instead, freeze the cutover date and report pre-cutover periods under the old policy; do not mutate records.

## 8. UI and permissions

- Settings → Commissions remains the sole rule configuration location.
- Calculator shows the applicable rule(s), effective dates, enablement, eligible count and an actionable missing-rule warning, with a link to manage rules.
- Opening Commissions shows a live read-only current-month preview and employee breakdown. It never persists records.
- Finalize, Approve and Pay remain separate actions.
- Salesmen see only their own calculations through My Commission.
- `commissions.manage` controls rules/finalization/approval; `commissions.payout` additionally controls payment; `commissions.view` controls visibility. Backend middleware remains authoritative.

## 9. Known limitations

- The ledger is not full double-entry accounting; commission payable is a derived management-reporting value.
- A fixed commission remains payable on a partially returned sale; only a fully returned sale zeroes it.
- Negative carry-forward is recovered from future commission; there is no separate cash recovery transaction. A positive adjustment remains pending when a zero payout is the result.
- Soft-deleted employees retain their commission identity through `withTrashed()` relations. Hard user deletion is blocked when commission history exists.
- Sale permanent deletion is blocked when commission history exists.
- No scheduled/background commission calculation, profit-based model, tiered targets or commission export was added.
