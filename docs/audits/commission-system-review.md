# Invenos — Commission System Architecture, Accounting & UX Review

**Status:** Read-only audit and recommendation. No application, migration, schema, frontend or configuration changes were made for this review.
**Implementation follow-up:** The accrual, payout, adjustment, return and live-reporting work is implemented and documented in [`docs/architecture/commission-lifecycle.md`](../architecture/commission-lifecycle.md).
**Branch / HEAD:** `variation/clothing-erp` / `bf53af1`
**Scope:** commission rules, calculations, approval, payout, ledger/reporting treatment, rule-management UX, employee attribution and historical reliability.
**Evidence:** `CommissionService`, commission migrations/models/controllers, FinancialReportService, SalesReportService, CashLedgerService, commission React pages, routes and existing tests.

---

## A. Current implementation

### A.1 Data model

Migration `2026_11_27_000005_create_commission_tables.php` defines four tables:

| Table | Important fields | Purpose |
| --- | --- | --- |
| `commission_rules` | `company_id`, `user_id`, `rate_type` (`percentage`/`fixed`), `rate`, `basis` (default `sale_total`), `starts_on`, `ends_on`, `is_active` | Date-effective, employee-specific rules |
| `commission_calculations` | `company_id`, `user_id`, `period_start`, `period_end`, `status` (`draft`/`approved`/`paid`/`void`), `total_base`, `total_commission`, `calculated_at`, `approved_at`, `approved_by`, `paid_at`, `paid_by`, `paid_amount`, `payment_reference`, `supersedes_id` | Formal calculation/settlement record |
| `commission_entries` | `calculation_id`, `sale_id`, `sale_date`, `rule_id`, `rate_type`, `rate`, `base_amount`, `commission_amount`, `entry_type` | Per-sale snapshot used by a calculation |
| `commission_adjustments` | `calculation_id`, `sale_id` (nullable), `amount`, `reason`, `created_by` | Signed corrections/returns/cancellations |

Notable schema facts:

- Entries snapshot `rule_id`, `rate_type`, `rate`, `base_amount` and `commission_amount`; historical calculations therefore retain their rate/amount even if the rule is later ended.
- `commission_entries.sale_id` and `commission_calculations.user_id` use `cascadeOnDelete()`. Normal user deactivation/removal is soft/company-membership based, but hard-deleting a user or sale can remove historical commission records.
- `commission_calculations.supersedes_id` exists but is not used anywhere in the codebase.
- There is no unique constraint on `(company_id, user_id, period_start, period_end, status)` or a formal “one current calculation per period” rule.

### A.2 Rule configuration

`CommissionService::createRule()` (`CommissionService.php:45`):

- Rejects an end date before the start date.
- Calls `assertNoOverlap()` for active rules for the same company/user.
- **Hard-codes `basis` to `sale_total`**; there is no UI or calculation path for profit/cost-based commission.
- Allows percentage or fixed rate per eligible sale.
- There is no rule edit endpoint; `CommissionRuleController` supports create and end only. Ending a future rule deactivates it; ending an active rule sets `ends_on` to yesterday (`endRule()`, line 69).

`ruleOn()` (line 111) resolves the active rule for the **sale date**:

```text
is_active = true
AND starts_on <= sale date
AND (ends_on IS NULL OR ends_on >= sale date)
ORDER BY starts_on DESC
```

This is the correct foundation for historical rules: a calculation cannot select an arbitrary rate; the applicable date rule is resolved automatically.

### A.3 Preview and save

`preview()` (`CommissionService.php:129`):

- Filters `Sale::forCompany(company_id)`, `salesman_id = selected employee`, sale date in the period, and excludes invoice numbers starting `RET-`.
- Computes each base as `max(0, grand_total - return_total)`.
- Resolves the rule for each sale date.
- Marks a sale ineligible if commission is disabled, the net base is zero, no rule applies, or the sale is already allocated to another non-void calculation.
- Returns rows, total base, total commission and excluded count. It is read-only.

`save()` (line 217):

- Re-runs preview.
- Rejects saving if there are no eligible rows.
- Creates a calculation with status `draft`, unless company setting `approval_required` is false, in which case it is created `approved`.
- Writes a `commission_entries` row for each eligible sale with the rule/rate/amount snapshot.
- Does not create an Expense row, FinancialTransaction or payable.
- Does not enforce a unique period or supersede an existing calculation.

### A.4 Approval, void, adjustment and payout

- `approve()` (line 266) changes `draft → approved`; no financial transaction and no expense.
- `markPaid()` (line 277) locks the calculation, rejects already-paid/void records, creates one outgoing `payout` FinancialTransaction with `source_type='commission'`, `source_id=<calculation id>` and idempotent `event_key='commission-payout:<id>'`, then sets `paid`, `paid_at`, `paid_by`, `paid_amount=total_commission`, and the reference.
- `void()` (line 326) changes a non-paid calculation to `void`; paid calculations cannot be voided.
- `adjust()` (line 345) creates a signed adjustment row; it does not update the calculation total, does not create a financial transaction, and does not settle or apply the adjustment to any future calculation.
- The payout amount is **`total_commission`, not `total_commission + adjustments`** (line 292). This is a verified correctness gap.
- The pay endpoint in `CommissionController@pay` (around line 179) enforces approval when `approval_required` is true; the service itself has no approval-status guard.

### A.5 Commission screens

```text
Settings → Commissions (/company/settings/commissions)
├── enabled / approval_required toggles
├── link to Sales Commission Rules (/company/commission-rules)
└── link to Commission workspace (/company/commissions)

Utilities → Commissions (/company/commissions)
├── History (default)
├── Calculate (/company/commissions/calculator)
└── Calculation detail (/company/commissions/{id})
    ├── entries
    ├── adjustments
    ├── approve
    ├── void
    └── mark paid
```

- `CommissionTabs` exposes only **History** and **Calculate**; rules are configured in Settings, not in the workspace.
- The Calculator selects employee and dates, calls the preview endpoint, shows eligible/excluded sales, then saves. It does not display which rule will apply until the preview rows are returned.
- History now shows earned/approved/paid/outstanding summary cards, employee/status/period filters, adjustments, net commission and paid amount.
- `Show` performs approve/void/pay/adjust; the pay action records the ledger payout.
- My Commission is a separate salesman-only view scoped to the authenticated user.

### A.6 Actual lifecycle

```text
Sale completed
  → salesman_id/cashier_id/created_by persisted; no commission record
  → commission calculation is never automatic

Preview
  → read-only, resolves rule by sale date, nets returns
  → no calculation record, no expense, no cash

Save/Finalize
  → calculation + per-sale snapshot entries
  → status draft (or approved if approval is disabled)
  → no expense, no cash

Approve
  → status approved
  → no expense, no cash, no payable in the financial reports

Pay
  → one idempotent payout FinancialTransaction
  → status paid + paid_amount = total_commission
  → cash outflow in the ledger

Adjust
  → adjustment row only
  → no cash, no expense, no settlement, no change to paid_amount

Void
  → status void for a non-paid calculation
  → no cash/expense reversal; paid calculations cannot be voided
```

---

## B. Answers to the four questions

### 1. Is commission correctly accounted for as an expense, and do all financial reports calculate it correctly?

**Current answer: partially, and not consistently.** The system is _cash-basis at payout_, not accrual.

| Event | Commission status | Current expense impact | Current cash/bank impact |
| --- | --- | --- | --- |
| Sale completed | none | None | Sale collection/receivable recorded independently |
| Commission calculated | draft | None | None |
| Commission approved | approved | None | None |
| Commission paid | paid | Recognized in P&L/Financial Overview via the payout ledger row; not an `Expense` record | Cash out |
| Commission adjusted | adjustment | None until a future payout; does not change `paid_amount` | None |
| Commission voided | void | None (paid cannot be voided) | None |
| Sale returned before calculation | none/eligible change | None directly; next preview nets `return_total` | Refund handled by returns/ledger |
| Sale returned after calculation | existing calculation unchanged | No automatic adjustment | No automatic adjustment |
| Sale returned after payout | paid calculation unchanged | No automatic reversal; manual adjustment only | No automatic clawback |

Verified:

- Calculation and approval create **no** Expense row and **no** FinancialTransaction.
- `markPaid()` does create exactly one idempotent `payout` FinancialTransaction (`CashLedgerService` unique `event_key`; `CommissionService.php:277–318`).
- `FinancialReportService::overview()` adds `commission_payouts` (payouts with `source_type=commission`) to net profit and to `expenses.total_expenses` (`FinancialReportService.php:41–63, 109–115`).
- `SalesReportService::profit()` also subtracts `commission_payouts` from net profit (`SalesReportService.php:317–356`).
- Cash flow uses `CashLedgerService::summary()`, whose `CASH_TYPES` include `payout`, so commission payouts appear in cash out.
- The `Expense` report/list only reads the `Expense` table; it does **not** include commission.
- The P&L UI shows `Operating Expenses` from `Expense` only and then a lower `Net Profit`; it **does not display the commission payout line**, even though the backend subtracts it. The figures cannot be reconciled from the screen (`PnLReport.tsx:88–101`).
- Financial Overview displays `expenses.operating_expenses` (which excludes commission) and a `Total Costs` value that includes commission, but has no commission row (`FinancialOverview.tsx:82–92`).
- Balance sheet does **not** include commission payouts in retained earnings and does **not** include unpaid approved commission as a liability (`FinancialReportService.php:197–215`). Because owner capital is a balancing figure, the statement still “balances”, but the commission obligation is effectively absorbed into owner capital rather than disclosed.
- No double count exists **today** because payouts are not also stored as `Expense` rows. That could change if someone adds Expense rows at approval without removing the payout subtraction.

**Recommendation:** choose an explicit accounting policy and make reports obey it:

- **Recommended target (accrual at approval):** an approved calculation is commission expense + commission payable. Paid calculations settle the payable and create only a cash payout; do not subtract the payout a second time. Because the existing ledger is single-entry, derive the expense/payable from `commission_calculations` (and adjustments) rather than creating duplicate Expense rows or a parallel ledger.
- **Acceptable minimal alternative (cash basis at payout):** keep the current recognition, but label it as cash basis, show a **Commission payouts** line in P&L, show **Outstanding commission (memo)** in commission/management reporting, and do not imply that unpaid approved commission is already an expense. Do not call the balance sheet a full accrual statement.

The payout amount must use the net commission after adjustments. Adjustments made after payout should become a payable/receivable for the next settlement, never silently rewrite a paid record.

### 2. What should commission be based on?

**Current:** net sales value:

```text
base = max(0, grand_total − return_total)
```

- `grand_total` is already after invoice-level and line discounts.
- `return_total` is maintained by the return workflow (`ReturnService` updates the original sale’s `return_total`).
- Percentage or fixed amount per eligible sale.
- No cost/profit basis is implemented; `commission_rules.basis` is always written as `sale_total` by `createRule()`.
- Credit sales are commissionable immediately: `preview()` does not check `payment_status` or `outstanding_balance`.
- `salesman_id` is the recipient; `cashier_id`/`created_by` are separate attributions.

**Recommendation for a retail ERP default:**

- Use **net sales (discounted, net of returns)** as the default basis. It is explainable to staff, works when historical product cost is imperfect, and avoids rewarding revenue that was returned.
- Keep **fixed amount per eligible sale** as the second supported model. It is already implemented and useful for simple incentives.
- Do **not** make gross-profit commission the default. It needs a reliable, immutable cost snapshot for every sale; Invenos has `sale_items.cost_price`, but purchase-cost changes, uncosted stock and returns make it easy to produce numbers staff cannot reproduce. Offer it later only as an optional, explicitly documented model.
- Tiered/monthly targets are a future enhancement, not a V1 requirement.
- Discounts: commission on the discounted total.
- Returns: commission on net of returns; a return after finalization needs an adjustment. Partial returns reduce the base by the returned amount.
- Void/cancelled sales: never commissionable; a soft-deleted sale is excluded from future preview. Existing finalized calculations require a void/reversal or adjustment; never silently rewrite.
- Credit sales: policy decision. If salesmen are allowed to earn on credit, commission is an obligation before cash collection. If the business wants cash-basis incentives, add a “commission only on paid invoices” setting; do not change the default silently.
- Recipient: default to the **salesman** (person responsible for the sale). Cashier and creator are processing/audit attribution and should not receive commission unless a separate explicit rule says so. Current preview correctly uses `salesman_id`.

### 3. Where should rules be configured and selected?

**Current behavior:**

- Rules are created/ended in **Settings → Commissions → Sales Commission Rules**.
- The Calculator does **not** let the user choose a rule; `ruleOn()` automatically resolves the rule for each sale date. That is the correct business behavior.
- The Calculator displays the applied rate only after preview rows return; it does not show a rule summary before calculation and has no contextual rule-management shortcut.
- The Settings category page links to both Rules and the workspace; `CommissionTabs` has only History and Calculate.

**Evaluation:**

| Option | Assessment |
| --- | --- |
| A. Rules only in Settings | Correct source of truth, but causes navigation churn and makes “no rule” failures harder to resolve |
| B. One Commission workspace with Overview/Calculator/Rules/History/Payouts | Good discoverability, but duplicates the Settings configuration area and increases the surface |
| C. Settings remains the configuration home, Calculator shows the applicable rule and a contextual manage link | Best fit: preserves one configuration authority, removes navigation friction, prevents arbitrary rule selection |

**Recommendation: Option C.**

- Keep rule creation/ending in Settings → Commissions.
- In the Calculator, after employee/date selection, show:
  - the applicable rule(s), rate/type and effective dates;
  - a clear “no rule for this period” warning with a link to manage rules;
  - the resolved rate per preview row (already present after preview).
- Do **not** add a per-calculation “choose any rule” selector. The rule must be resolved by sale date, otherwise historical calculations can use the wrong rate.
- Keep overlap prevention. Existing `assertNoOverlap()` rejects overlapping active rules; historical entries already snapshot the applied rule.
- Rule editing should not rewrite a historical calculation. Ending a rule and creating a new one is the correct versioning path; `supersedes_id` can support explicit recalculations later.

### 4. Manual calculation vs automatic reporting

**Current:** manual only. Nothing is computed until the administrator selects employee/period and clicks Calculate; only then can a calculation be saved. History shows saved calculations and a summary; it does not show live earned commission for the current period.

**Recommendation: Hybrid (Model D) with a live read-only preview and explicit finalization.**

- Opening the Commission workspace should show a **live preview** for the current month (or selected period) without creating records. It should summarize calculated/draft, approved, paid and outstanding amounts.
- Selecting an employee/period should refresh the preview automatically or via a clear “Refresh preview” action.
- The Calculate button must remain a **preview** action; a separate **Finalize/Save calculation** action creates the immutable calculation and entries.
- Do **not** automatically create draft calculations in the background. That would create noise, duplicate periods and ambiguity about which record is authoritative.
- Do **not** automatically mark anything approved or paid.
- Default period: monthly, with the current month as the initial range. Weekly/daily views can be filters, not separate settlement cycles.
- New sales after finalization affect live preview but must not mutate the finalized calculation. Use an explicit superseding calculation (the unused `supersedes_id`) or an adjustment.
- Returns after calculation: create an adjustment or recompute only through an explicit superseding calculation; never silently rewrite approved/paid entries.
- Rule changes after finalization do not change existing entries (rate/rule snapshot is already stored).
- Duplicate finalization should be prevented: current `allocatedSaleIds()` prevents reusing the same sale in another non-void calculation, but the same employee/period can still have multiple calculations for newly added sales. Add an explicit period/finalization guard or define `supersedes_id` as the correction path.
- Paid records remain immutable; approved records should be voidable only before payment, with an audit reason.

---

## C. Recommended architecture

### C.1 Rule and calculation flow

```text
Sale
  ├── salesman_id (recipient)
  ├── cashier_id / created_by (processing/audit only)
  ├── grand_total (after discounts)
  └── return_total (updated by returns)

Commission preview (read-only)
  ├── resolve rule by sale date
  ├── base = grand_total − return_total
  ├── percentage or fixed amount
  └── exclude already allocated / disabled / zero-base sales

Finalize
  ├── snapshot calculation + entries (rule_id, rate, base, commission)
  ├── status draft (or approved when approval is disabled)
  └── no cash movement

Approve
  ├── status approved
  ├── accrual: expense + payable (derived from calculation)
  └── no cash movement

Pay
  ├── one idempotent payout FinancialTransaction
  ├── settle payable / move cash
  ├── status paid
  └── no second commission expense

Adjust
  ├── before payout: adjust the amount to settle
  ├── after payout: carry to next settlement / receivable
  └── never rewrite paid entries
```

### C.2 Financial treatment

Recommended accrual-at-approval treatment using the existing tables (no duplicate ledger):

| Report | Commission treatment |
| --- | --- |
| Financial Overview | Show commission expense for approved/paid calculations and commission payable separately; remove the payout-only expense subtraction if accrual is adopted |
| P&L | Deduct commission expense recognized at approval; show a distinct “Commission expense” line |
| Cash Flow | Show actual commission payouts as cash out (already supported by the ledger) |
| Balance Sheet | Include `commission payable = approved net − paid` as a liability; retain paid payouts in cash; do not double count |
| Expense list | Do not insert commission into `Expense`; commission is a distinct ledger/domain expense |
| Commission workspace | Calculated/draft, awaiting approval, approved payable, paid, outstanding, adjustments |

If the business chooses cash basis, keep the payout-only recognition, but label it clearly and expose it as a line in P&L; add a memo for outstanding approved commission. The current half-visible treatment (net profit reduced, no UI line; balance sheet ignoring it) is the worst of both.

### C.3 Correction rules

- **Returns before finalization:** preview immediately nets `return_total`.
- **Returns after finalization but before payout:** adjustment reduces the amount payable; payout must use net commission.
- **Returns after payout:** adjustment is a receivable/next-period deduction; do not edit paid records.
- **Voided sale/calculation:** paid records never become void; use adjustments/reversals.
- **Rule change:** new calculations use the new rule; old entries keep snapshots. No retroactive rewrite.
- **Employee removed:** retain calculation/history; display employee name/history as historical. Do not delete records when company membership ends. Protect against hard-delete cascade in the schema.
- **Duplicate period:** prevent or require an explicit superseding calculation; record `supersedes_id`.

---

## D. Recommended UX

### D.1 Commission workspace

Keep Settings as the configuration home, but remove navigation friction:

```text
Utilities → Commissions
├── Overview / History (default)
│   ├── live period summary
│   ├── calculated (draft), awaiting approval, approved payable, paid, outstanding
│   ├── employee, status, period filters
│   └── calculation rows → detail
├── Calculate
│   ├── employee + period
│   ├── applicable rule summary (rate/type/effective dates)
│   ├── live preview rows
│   ├── Refresh preview
│   └── Finalize calculation
└── Detail
    ├── entries, adjustments
    ├── approve / void (pre-payout)
    └── pay (net payable)
```

The **Rules** management link stays in Settings; a contextual “Manage rules” shortcut from Calculate is sufficient. Do not duplicate rule editing in both places.

### D.2 Behavior

- Show the live preview automatically for the current month once an employee is selected; Calculate/Refresh is explicit and never persists.
- Finalize is a distinct, confirmed action.
- Show “No rule applies” with a link to Settings → Commissions.
- Show status and next action at all times: Draft → Approve; Approved → Pay; Paid → read-only; Void → read-only.
- Show adjustments separately and show the net payable, not just gross calculation.
- Payment dialog should show the net amount and method/reference; the payout should not exceed the net outstanding.

---

## E. Gap analysis

| Area | Current behavior | Problem | Recommended change | Priority |
| --- | --- | --- | --- | --- |
| Expense recognition | No expense at sale/calculation/approval; only at payout | Profit overstates until payout; approved obligation is invisible | Adopt approval-based accrual or explicitly document cash basis | High |
| Payout amount | `paid_amount = total_commission`; adjustments ignored | Overpay/underpay after adjustments; summary outstanding can go negative | Pay `total_commission + adjustments` for unapplied adjustments; settle adjustments once | High |
| P&L UI | Backend subtracts payout; UI shows only Expense operating costs | Users cannot reconcile net profit; no commission line | Add commission expense/payout line and clear definition | High |
| Balance sheet | No commission payable or payout in retained earnings | Approved unpaid commission is not disclosed; owner capital absorbs it | Add derived commission payable; deduct recognized commission from retained earnings | High |
| Expense report | `Expense` table only | Commission is absent; users may assume it is included | Keep separate; surface commission in financial reports, not as duplicate Expense rows | Medium |
| Returns after finalization | No automatic adjustment/return calculation | Commission can remain inflated after a return | Generate adjustment/superseding calculation; auto-suggest from return | High |
| Cancelled/voided sales | Existing finalized calculation unchanged | Commission can remain on a cancelled sale | Reverse via adjustment/void workflow | High |
| Adjustment lifecycle | Adjustment rows are never applied/settled | Paid amount and outstanding do not reconcile | Add applied/settled state or next-calculation settlement | High |
| Rule coverage UX | Calculator shows “no rule” only after preview; rules only in Settings | Navigation friction; admin must guess missing config | Show applicable rule and contextual Settings link | Medium |
| Manual-only preview | No live earned commission | Admins must click Calculate to see performance | Live read-only preview + explicit Finalize | Medium |
| Duplicate periods | `allocatedSaleIds` prevents reuse; period uniqueness not enforced | Multiple calculations for same employee/period can appear | Add finalization guard or explicit `supersedes_id` flow | Medium |
| Rule basis | `basis` always `sale_total`; no other basis path | Schema implies a capability that does not exist | Keep net-sales default; document or remove unused basis flexibility | Low |
| Rule editing | Create/end only; no edit | Cannot correct a future rule without ending/recreating | Allow future-rule edit or new version; never rewrite past | Medium |
| Rule percentage cap | No max validation | A typo can create an absurd percentage | Validate percentage ≤ 100; fixed non-negative | Low |
| Historical employee deletion | User/sale FKs cascade on hard delete | Hard delete can remove commission history | Restrict/soft-delete historical references | Medium |
| Commission export | None | No CSV for commission report | Add export only if operational demand exists | Low |
| Live KPIs | History shows saved summary | No live earned/awaiting figures | Add live summary for current period | Medium |
| Rule versioning | Entries snapshot rule/rate; `supersedes_id` unused | Recalculation/versioning path is undefined | Use `supersedes_id` for explicit recalculations | Medium |
| Approval audit | Void has no reason; approval actor stored | Correction audit is incomplete | Require reason on void/adjustment; show actor/time | Low |
| Payout date | Always `now()` | Cannot record a historical/actual payout date | Add payment date input; use it in ledger | Low |

---

## F. Implementation scope (recommended sequence)

### Critical financial correctness

1. Decide and document accrual vs cash-basis policy.
2. Make payout amount net of adjustments; prevent negative/duplicate settlement.
3. Add commission expense/payable reporting consistently; remove payout double-count risk.
4. Add return/cancellation adjustment behavior; never silently rewrite paid records.
5. Fix P&L/overview/balance-sheet consistency and UI lines.

### Calculation and rule logic

6. Keep date-based rule resolution and snapshot; do not add arbitrary rule selection.
7. Add missing-rule context and percentage validation.
8. Add explicit finalization/period guard or `supersedes_id` workflow.
9. Define how adjustments settle before/after payout.
10. Decide credit-sale policy and make it explicit.

### UX

11. Add applicable-rule summary and contextual rule-management link in Calculator.
12. Add live read-only summary/preview with explicit Finalize.
13. Clarify draft vs earned vs approved vs paid labels.
14. Show net payable and adjustment settlement.

### Reporting

15. Commission expense/payable in financial reports.
16. Commission KPIs in workspace; optional employee-detail snapshot.
17. Export only if needed.
18. Add commission to P&L UI line items (backend already computes).

### Optional future

19. Profit/cost-based commission with historical cost snapshots.
20. Tiered/target-based commissions.
21. Scheduled/daily commission calculations (not recommended for V1).
22. Commission export/sharing.

---

## G. Risks and trade-offs

- **Accounting change risk:** switching from cash-basis payout recognition to approval accrual changes reported profit and balance-sheet liabilities. Historical comparisons need an explicit cutover note. Do not retroactively rewrite old reports without labeling the policy.
- **Double-count risk:** the existing code already subtracts payouts in P&L and overview. If Expense rows are added at approval without removing payout subtraction, commission is counted twice. Derived accrual avoids this.
- **Adjustment settlement risk:** paying `total_commission` while adjustments exist creates over/underpayment. After-payout adjustments need a carry-forward mechanism.
- **Historical mutation risk:** editing rules or recalculating periods can make paid records inconsistent. Entries already snapshot rule/rate; preserve paid records and use `supersedes_id`/adjustments.
- **Return timing risk:** returns can arrive days after payout; automatic reversal must be a compensating adjustment, not a deletion.
- **Hard-delete risk:** `cascadeOnDelete` on user/sale FKs can destroy commission audit history.
- **UX risk:** moving rules entirely into the Calculator workspace duplicates Settings; keeping rules only in Settings without context causes navigation churn. Option C avoids both.
- **Adoption risk:** live preview may be mistaken for an approved payable. Label it “preview/calculated” and keep approval/settlement actions explicit.
- **Performance:** per-sale rule resolution and per-calculation preview are fine for small retail; a multi-outlet/high-volume rollout should batch/aggregate and index sale dates/employee IDs.
- **Single-entry ledger limitation:** the current ledger is not full double-entry accounting. The recommended derived payable is a management-reporting approach, not a claim of formal accounting compliance.

---

## H. Product owner decisions

These genuinely require approval before implementation:

1. **Accounting policy:** accrual at approval (recommended for accurate profit/payable) or explicit cash basis at payout?
2. **Commission basis:** default net sales after discounts/returns (recommended), or gross sales, or profit-based? Should fixed-per-sale remain the only alternative?
3. **Credit sales:** earn commission on invoice, or only after the invoice is fully paid? If the latter, how should partial payments/returns behave?
4. **Adjustment settlement:** when an adjustment occurs after payout, should it reduce the next commission payout, create a receivable, or require a separate recovery action?
5. **Recipient:** commission is currently paid to `salesman_id`; confirm cashier/creator never receive commission unless separately configured.
6. **Finalization guard:** should one employee/period have only one active finalized calculation, with `supersedes_id` for corrections, or allow multiple partial calculations?
7. **Approval policy:** is approval globally per company, per employee, or both? Current setting is company-wide.
8. **Rule editing:** should future-dated rules be editable, or must they always be ended and recreated?
9. **Default period:** monthly settlement (recommended) or weekly?
10. **Commission report exposure:** should salesmen see only their own paid/pending totals (current) or also draft/preview information?

---

## Verification note

This review did not alter code, data, migrations or UI. Existing commission tests cover percentage/fixed, date-aware rules, overlap rejection, returns-net calculation, paid immutability, adjustments, duplicate-prevention, company isolation, disabled commission, approval-disabled auto-approval, cross-company adjustments, self/visibility boundaries and payment idempotency. They do **not** currently assert:
P&L/balance-sheet commission treatment, payout net of adjustments, after-payout settlement, automatic return adjustments, duplicate-period finalization, or live-preview behavior. Those should be added with the chosen policy.
