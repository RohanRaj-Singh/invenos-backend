# P1 Return COGS Design

**Status:** Implemented in the P1 milestone. See `p1-return-cogs-implementation.md`. This document remains the design record.

## Current behavior

`SalesReportService::profit()`:

1. Sums gross sales.
2. Sums completed sale returns.
3. Subtracts returns from gross revenue.
4. Collects `reference_id`s of sales with completed returns.
5. Excludes those entire sales from the COGS query.
6. Reports gross profit as net revenue minus COGS.

The exclusion prevents double-counting a fully returned sale, but for a partial return it removes the whole sale’s COGS.

## Example

```text
Sale 50 @ 180
Cost basis 110
Revenue 9,000
COGS 5,500
Gross profit 3,500

Return 10 saleable units
Net revenue 7,200
Expected remaining COGS 4,400
Expected gross profit 2,800
```

Current report excludes the sale from COGS while still netting the return revenue, overstating gross profit.

## Correct calculation direction

For each returned sale item:

```text
returned_base_qty = sum(completed return items' base_quantity for that original sale item)
remaining_base_qty = max(0, sale_item.base_quantity - returned_base_qty)
remaining_cogs = remaining_base_qty × sale_item.cost_price
```

Aggregate at sale and period level. Use original `SaleItem.cost_price` snapshots, never current average cost.

## Disposition handling

- Saleable/restocked return: reduce COGS by original cost for returned quantity.
- Damaged/non-restocking return: inventory is written off separately; financial COGS policy must be explicitly decided. Do not assume the same treatment automatically.
- Multiple partial returns: sum completed return quantities per original item; clamp at the original sold quantity.
- Reversed/cancelled returns: exclude from the reduction.
- Full return: remaining COGS is zero.
- Supplier return: separate from customer COGS, but may affect supplier balance/payable.

## Affected surfaces

- `SalesReportService::profit()`
- Profit/bill-wise report response.
- Any consumer that derives COGS from sale items.
- Existing `ReportsTest` and future partial-return report tests.

## Required tests before implementation

1. Partial saleable return.
2. Partial damaged return.
3. Multiple partial returns.
4. Full return.
5. Return after a later purchase.
6. Return after price change.
7. Return reversal.
8. Mixed-disposition return.
9. Report reconciliation with sale-item COGS snapshots.

No report code was changed in this P0 milestone.
