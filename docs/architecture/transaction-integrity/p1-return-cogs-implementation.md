# P1 Return COGS Implementation

## Previous behavior

`SalesReportService::profit()` subtracted completed return totals from revenue but excluded the entire original sale from COGS whenever any completed return referenced it. Partial returns therefore overstated gross profit. Day Book and Financial Overview calculated sale COGS without any return reduction.

## Implemented calculation

A single `CogsReportService` now owns the formula:

```text
gross sale COGS =
  sum(sale_items.base_quantity × sale_items.cost_price)
  for active sales in period

returned COGS =
  sum(return_items.base_quantity × original sale_items.cost_price)
  for completed SALE returns in period
  where:
    return item is saleable (restock = true)
    OR return's snapshotted non-restocking treatment = reverse

net COGS = gross sale COGS - returned COGS
gross profit = net revenue - net COGS
```

Rules:

- Use `base_quantity`, not packaging quantity.
- Use `sale_items.cost_price`, never current product/average cost.
- Exclude pending, cancelled, reversed and soft-deleted returns.
- Returned quantity is validated by `ReturnService` against previously completed returns.
- Reversed returns are excluded.
- Saleable returns always reverse original COGS (invariant).
- Non-restocking/damaged returns follow the snapshotted company policy.

## Settings introduced

### `accounting.non_restocking_return_cogs`

Values:

```text
retain  (default) — keep original COGS
reverse           — reverse original COGS for returned quantity
```

Stored in company settings, rendered in Inventory → Returns & accounting.
At return completion, `returns.non_restock_cogs_treatment` snapshots the policy.
Historical reports use the snapshot, so later setting changes do not rewrite history.

Migration:

```text
returns.non_restock_cogs_treatment varchar(20) nullable
```

Null historical rows are interpreted as the historical default (`retain`).

## Settings evaluated but not implemented

- **Saleable return costing:** fixed to original sale cost; no setting.
- **Damaged return treatment:** current schema only distinguishes `restock` true/false, not damaged vs generic non-restock. The non-restocking policy covers both for now. A dedicated setting needs a real disposition field.
- **Return accounting date:** default remains return completion/return date. Adjusting closed historical sale periods is deferred.
- **Profit reporting basis:** accrual remains authoritative. Cash-based profitability is a separate report, not a COGS configuration.
- **Stock adjustment valuation:** unchanged; not part of this milestone.

## Reports using the shared service

- `SalesReportService::profit()` aggregate and bill-wise.
- `DayBookReportService::generate()`.
- `FinancialReportService::overview()`.
- `FinancialReportService::balanceSheet()` retained earnings/COGS up to date.

## Historical integrity

- No sale-item cost is rewritten.
- No return quantity is changed.
- No completed return is recalculated from the current company setting.
- The return snapshot is written atomically in `ReturnService::completeReturn()`.
- Failures roll back the return completion and snapshot together.

## Test evidence

`tests/Feature/Reports/ReturnCogsTest.php`:

- Partial saleable return: revenue 7,200; COGS 4,400; gross profit 2,800.
- Multiple partial returns accumulate.
- Non-restocking default retain: COGS 5,500.
- Company reverse policy: COGS 4,400; policy snapshot survives later setting change.
- Full return: net revenue/COGS/profit 0.
- Reversed return: excluded.
- Day Book and Financial Overview use the same net COGS.
- Purchase-price change after sale does not rewrite historical COGS.

`tests/Feature/Company/CompanySettingsTest.php` covers setting defaults, company isolation and invalid values.

## Verification

```text
ReturnCogsTest: 8 passed
Full backend suite: 672 passed, 5 failed, 3799 assertions
TypeScript: passed
Production build: passed
git diff --check: clean
```

The five failures are the existing baseline; no new failure was introduced.

## Remaining limitations

- No separate damaged disposition or damaged COGS setting.
- No closed-period return-date adjustment.
- No cash-basis profit view.
- No true concurrency test for simultaneous return completion.
- No browser-level report verification.
