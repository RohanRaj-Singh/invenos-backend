# Financial and COGS Reconciliation

## Authoritative costing policy

Inventory uses weighted average through `InventoryService::applyIncomingCost()`. Sale items snapshot `cost_price` at sale time. Purchase returns use current weighted average; sale returns use the original sale item cost.

## Verified happy path

```text
Purchase 100 @ 100 = 10,000
Sale 30 @ 150 = 4,500
COGS = 30 × 100 = 3,000
Gross profit = 1,500
Closing stock = 70 @ 100 = 7,000
```

Purchase outstanding = 6,000; customer outstanding = 2,500. These reconcile in the simulation.

## Multiple purchase costs

```text
100 @ 100 + 100 @ 120 = 200 @ 110
```

The second purchase test and weighted-average code confirm this. The exact three-purchase fixture was not separately run.

## Partial return — corrected

`CogsReportService` now calculates gross sale COGS minus returned COGS:

```text
sale COGS = sale_items.base_quantity × original sale_items.cost_price
returned COGS = return_items.base_quantity × original sale_items.cost_price
                for completed sale returns
                where restock = true
                or return's snapshotted non-restocking policy = reverse
```

For the 50-unit example:

```text
Revenue 9,000
Return 10 saleable units: revenue -1,800
Net revenue 7,200
Net COGS 4,400
Gross profit 2,800
```

Verified by `ReturnCogsTest`; Day Book and Financial Overview use the same service.

## Sale deletion

Deletion restores stock and reverses linked cash rows; the sale is soft-deleted. The profit report excludes deleted sales from COGS. This happens to avoid counting a deleted sale, but it means COGS is not a persisted reversal entry—it is report-derived.

## Purchase deletion after sale

The unsafe path is now blocked by the P0 purchase lifecycle guard. A purchase with any later inventory movement for its products cannot be deleted; stock, supplier balance, sale-item cost and audit state remain unchanged. Unused purchase deletion still works.

This preserves the historical COGS and inventory narrative. The remaining financial-reporting defect is the partial-return COGS calculation, not purchase deletion.

## Supplier and customer balances

- Purchases raise supplier payable and record initial payment.
- Sales raise customer receivable and record initial collection.
- Payment reversals are tested.
- Purchase deletion after stock has been sold can still break the stock side even though the cash side is reversed.

## Unsupported accounting features

- Landed-cost allocation.
- Expense-to-purchase/production cost allocation.
- Batch/lot COGS layers.
- Purchase-price history.
- Explicit COGS reversal records for returns.

## Reconciliation verdict

**PARTIAL.** Happy-path values reconcile; purchase deletion and partial-return COGS reporting do not.
