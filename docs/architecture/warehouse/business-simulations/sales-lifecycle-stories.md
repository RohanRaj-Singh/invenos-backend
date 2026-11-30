# Sales Lifecycle Stories

## C1 — Normal wholesale sale

Actual tested flow:

```text
Purchase 100 @ 100
Sell 30 @ 150
Receive 2,000 of 4,500
```

Result:

```text
stock = 70
sale total = 4,500
customer outstanding = 2,500
COGS snapshot = 30 × 100 = 3,000
gross profit = 1,500
```

**Verdict:** PASS.

## C2 — Sale with different product costs

`SaleItem` persists `cost_price` and `base_quantity` per line. The mechanism supports line-level COGS, but the full multi-product scenario was not independently executed.

**Verdict:** PARTIAL (mechanism proven; multi-line fixture not executed).

## C3 — Partial customer return

The return suite verifies:

- Saleable return restocks.
- Damaged return uses stock-in then damage write-off when configured.
- Refund and store credit paths.
- Customer balance.
- Duplicate completion rejection.
- Return reversal compensates every recorded effect.
- Over-return rejection.

Actual stock in `ReturnServiceTest`: sale of 10 from 1,000, return 4 → 994; non-restock return → 990 after write-off.

**Verdict:** PASS for stock/refund/credit behavior. COGS reporting caveat below.

## C4 — Full customer return

The return suite covers full refund and refund/credit combinations. Return totals update the original sale’s `return_total`/`return_status`.

**Verdict:** PASS for tested stock/customer/ledger effects.

## C5 — Sale deleted after payment

Actual lifecycle test:

```text
Purchase 100
Sell 20
Receive 1,000
Delete sale
```

Result:

```text
stock restored from 80 to 100
sale soft-deleted
Sale.deleted audit row exists
```

The ledger service reverses linked cash rows and the policy updates customer balance. Sale deletion does not edit historical inventory movements; it writes compensating adjustments.

**Verdict:** PASS for stock restoration and audit. Caveat: COGS is report-derived, so the deletion’s financial interpretation depends on excluding the soft-deleted sale, not on a persisted COGS reversal.

## C6 — Sale edited after payment

There is no supported sale-edit workflow. Creation is the transaction; correction requires a return or lifecycle action. Direct edits would need controlled stock/ledger reversal.

**Verdict:** NOT SUPPORTED.

## C7 — Sale with insufficient stock

Before remediation, stock 3 + sale 10 produced `-7`. After the company-policy guard:

```text
sale is rejected
no stock movement
no sale record
```

This is now covered by `SalesTest` and `RealWorldSimulationTest`. Negative stock remains available only when the company setting explicitly enables it.

**Verdict:** PASS.

## C8 — Duplicate and concurrent sales

Checkout idempotency tests pass for same key/payload, changed payload, failed retry, and company-scoped keys. No true parallel transaction/race test was run.

**Verdict:** PARTIAL. Do not claim concurrency safety beyond idempotency.

## Critical sales-report caveat

`SalesReportService::profit()` subtracts completed return totals from revenue but excludes the **entire sale** from COGS when any completed return references it. A partial return can therefore overstate gross profit. This is a financial-reporting defect, not a stock defect. See `financial-cogs-reconciliation.md`.
