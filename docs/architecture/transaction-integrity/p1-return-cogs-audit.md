# P1 Return COGS Audit and Policy

**Status:** Audit complete before implementation.

## Current calculation

`SalesReportService::profit()`:

```text
gross revenue = sales in date range
returns = completed SALE returns in date range
net revenue = gross revenue - returns
returned sale IDs = reference_id for every completed return in range
COGS = sale-item base_quantity × cost_price, excluding those whole sale IDs
gross profit = net revenue - COGS
```

For a partial return this removes the entire original sale’s COGS, overstating gross profit. It also treats a whole-sale return and a one-unit return identically.

Day Book and Financial Overview compute COGS from sale items but do not subtract returned COGS at all. They have the opposite inconsistency.

## Return data available

- `returns`: type, status (`completed`, `reversed`), reference_id, return_date, grand_total, company_id.
- `return_items`: reference_item_type/id, base_quantity, quantity, restock, total, product.
- `sale_items`: base_quantity, cost_price, unit_price, total.
- `ReturnService`: saleable returns restore stock; non-restocking returns stock in then write off; sale return movement cost uses original sale-item cost.
- `ReturnModel::returnedQuantityForItem()` checks completed returned quantity, but uses packaging quantity.

## Accounting invariants

- Use original `sale_items.cost_price`, never current average cost.
- Use normalized `base_quantity`.
- Exclude reversed/cancelled/pending returns.
- Completed returns only.
- Returned quantity cannot exceed sold quantity; existing service validation remains.
- Saleable return normally reverses original COGS.
- Non-restocking/damaged return has no automatic stock return; COGS policy is a business choice.
- Historical completed returns must retain the treatment used at completion.

## Policy decision

**Saleable returns (restock = true):** always reverse original sale COGS. Invariant, not configurable.

**Non-restocking returns (restock = false):** company setting:

```text
accounting.non_restocking_return_cogs
  retain  (default) -> keep original COGS; inventory loss is recorded separately
  reverse           -> reverse original COGS for the returned quantity
```

The setting is snapshotted on the return as `returns.non_restock_cogs_treatment` at completion. Historical reports use the snapshot, not the current setting.

**Damaged returns:** the current schema distinguishes saleable vs non-restocking via `return_items.restock`, not a separate damaged disposition. A separate `damaged_return_cogs` setting is deferred until a real disposition field exists. Damaged/non-restocking currently share the non-restocking policy.

**Return accounting date:** default is the return completion/return date. Period-adjustment-to-original-sale is deferred because it requires closed-period accounting semantics. It is not implemented as a setting in this milestone.

**Profit basis:** accrual remains authoritative. Cash-based profitability is deferred because it is a separate reporting view, not a COGS rule.

## Rejected/deferred settings

- Saleable return costing: fixed original cost, not configurable.
- Damaged return COGS: deferred until schema distinguishes damage from generic non-restock.
- Return accounting date: deferred; no closed-period model.
- Profit basis: deferred; would be a separate report.

## Affected reports

- `SalesReportService::profit()` aggregate and bill-wise.
- `DayBookReportService::generate()` COGS.
- `FinancialReportService::overview()`.
- `FinancialReportService::balanceSheet()` retained earnings/COGS-up-to.

A single `CogsReportService` will be used by all.
