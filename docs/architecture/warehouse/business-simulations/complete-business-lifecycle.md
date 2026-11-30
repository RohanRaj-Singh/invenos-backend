# Complete Business Lifecycle

## F1 — Product's complete life (tested subset)

Executed flow:

```text
Create product
  -> purchase 100 @ 100, pay 4,000
  -> sell 30 @ 150, receive 2,000
  -> inspect stock, average cost, outstanding balances and COGS
  -> produce 100 pieces at 250 / piece
  -> sell 20 pieces
```

Actual:

| Step | Stock | Value/cost evidence |
|---|---:|---|
| Purchase 100 | 100 | average 100 |
| Sell 30 | 70 | COGS 3,000; gross profit 1,500 |
| Production 100 | 170 (separate product fixture) | 250 / piece |
| Sell 20 produced pieces | 80 produced | COGS 250 / piece |

The produced and purchased stories are separate fixtures; they are not one combined product pipeline.

Not executed in one combined ledger:

- Supplier partial then final payment.
- Customer final payment.
- Customer return.
- Supplier return.
- Damage adjustment.
- All inventory, purchase, sales and financial reports against the same closing balance.

**Verdict:** PARTIAL.

## F2 — Multiple mistakes

Supported recovery paths:

- Duplicate production/adjustment requests are idempotent.
- Duplicate checkout key is idempotent.
- Production reversal is blocked after later stock activity.
- Sale deletion restores stock and writes audit history.
- Archived products are rejected for new operations.
- Negative sale is rejected unless company policy allows it.

Unsafe recovery:

- Deleting a purchase after stock has been sold can create negative stock and leave historical sale COGS untouched.
- There is no sale edit/cancel workflow; sale deletion is the available lifecycle action.
- No browser-level recovery test exists.

**Verdict:** PARTIAL / FAIL for purchase deletion.

## F3 — Month-end reconciliation

The stock and ledger happy path reconciles in the tested flow. Inventory/dashboard/report contract tests now pass. Remaining gaps:

- Partial-return COGS reporting excludes the entire sale from COGS.
- No automated full financial reconciliation across all reports.
- Purchase deletion can invalidate the stock narrative.
- No browser/report visual reconciliation.

**Verdict:** PARTIAL.

## Required unresolved decisions

1. Should a purchase be deletable after any of its stock has been consumed?
2. Should sale deletion reverse COGS explicitly or rely on excluding deleted sales from reports?
3. Should partial returns reduce COGS proportionally or use the original sale cost snapshot?
4. Should stock adjustments require a cost for positive corrections?
5. Should sale edits exist, or is return + recreate the only supported correction?
