# Purchasing Lifecycle Stories

## B1 — Normal supplier purchase

Purchase 100 pieces at 100 each, pay 4,000.

Actual:

```text
stock +100
purchase total 10,000
supplier outstanding 6,000
purchase inventory movement +100 @ 100 cost
supplier ledger payable +10,000 and cash payout -4,000
```

**Verdict:** PASS in the tested flow.

## B2 — Three purchases at different costs

Purchases:

```text
100 @ 100
100 @ 120
200 @ 140
```

The system applies weighted average. After the third purchase:

```text
stock = 400
average cost = (100×100 + 100×120 + 200×140) / 400 = 125
```

The exact three-purchase scenario was not separately automated, but the two-purchase weighted-average test and the same Inventory policy cover the mechanism.

**Verdict:** PASS for costing policy; PARTIAL for the exact three-purchase fixture.

## B3 — Delete purchase after stock has been sold

Story:

```text
Purchase 100 @ 100
Sell 40
Receive payment
Attempt the purchase deletion
```

Actual current result from `RealWorldSimulationTest::test_purchase_deletion_after_partial_sale_is_blocked_without_side_effects`:

```text
stock remains 60
sale cost snapshot remains 100
supplier balance unchanged
inventory movement count unchanged
purchase remains active (not soft-deleted)
no deletion audit row
clear deletion-blocker message
```

The guard rejects ordinary deletion when any later inventory transaction exists for any product received by the purchase. `REV-` no longer bypasses the negative-stock guard.

**Verdict:** PASS — unsafe deletion is rejected. Conservative limitation: even a later unrelated purchase of the same product blocks deletion.

## B4 — Edit purchase after stock receipt

There is no supported edit-through-ledger workflow for a received purchase. The safe alternative is a return/correction, not a direct bill edit. Direct editing would need a full compensating inventory/ledger workflow before it can be supported.

**Verdict:** NOT SUPPORTED.

## B5 — Supplier returns

Existing `PurchaseReturnTest` and `ReturnServiceTest` cover:

- Return quantity and stock reduction.
- Supplier balance/refund paths.
- Completed/reversed return lifecycle.
- Over-return rejection.
- Non-restocking return behavior.

**Verdict:** PASS for tested flows. Full historical COGS reconciliation after a supplier return is not explicitly proven.

## B6 — Payment then purchase deletion

The lifecycle service reverses cash rows attached to the purchase and decrements supplier balance. However B3’s stock-negative defect remains, so payment reversal does not make the deletion safe when stock has been sold.

**Verdict:** PARTIAL / FAIL for the stock-integrity portion.

## Required correction

Block purchase deletion when any of the purchased quantity has been consumed, or implement a controlled compensating workflow that preserves historical COGS and valuation. Do not solve this by allowing negative stock.
