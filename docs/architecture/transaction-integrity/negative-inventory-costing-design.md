# Negative Inventory Costing Design

**Status:** Design-only; no negative-inventory costing change in this milestone.

## Confirmed current behaviour

Scenario:

```text
Stock 0
Company allows negative stock
Sale 5 units at 180
Stock -5
SaleItem.cost_price = available cost at sale time (possibly null/0)
Purchase 10 @ 100
Stock +5
Average cost = 100
```

The sale is not revisited. Its COGS remains the snapshot available at sale time. The later purchase sets average cost from the new receipt because `applyIncomingCost()` clamps costed quantity at zero when stock is negative. No provisional COGS ledger or reconciliation entry exists.

### Effects

- Inventory quantity is operationally allowed to go negative.
- Current average can become the next purchase cost.
- Already-recorded sale COGS can be zero/unknown and is not corrected.
- Gross profit can be overstated or understated.
- Customer returns use the original sale-item cost snapshot, so a zero/unknown sale cost remains zero/unknown at return.

## Why this is hard

Weighted-average costing cannot identify which future receipt should cover which earlier negative sale. Multiple sales and multiple purchases require ordering and allocation decisions that the current model does not record.

## Options evaluated

### Option A — Provisional COGS and reconciliation

At negative sale time, mark the sale item as pending/unresolved. On later receipts, allocate a cost and post compensating COGS adjustments.

Requirements:

- Cost-status fields on SaleItem (pending/resolved/estimated).
- Allocation ledger/events.
- Recalculation of historical reports or explicit adjustment rows.
- Rules for partial coverage, multiple sales, multiple receipts, returns and deletion.

This is a substantial accounting extension; not safe to rush into the current milestone.

### Option B — Estimated cost with adjustment

Use the best available historical/default cost at sale time and later post an auditable estimate-to-actual adjustment.

Similar schema and reconciliation burden, plus estimate policy decisions. Not implemented.

### Option C — Strict costing flag (recommended near-term)

Allow the sale operationally when the company permits negative stock, but expose that its cost basis is unresolved. A safe implementation would require a persisted cost-status marker and report disclosure. No such marker exists today, so the current milestone only documents the limitation.

### Option D — Block negative stock

Rejected: it would remove an intentional company-level business feature.

## Recommended policy

For this milestone:

1. Preserve company-controlled negative stock.
2. Do not assign a later purchase price to earlier negative-stock sales.
3. Do not invent FIFO/lots.
4. Design a future explicit `cost_status` and reconciliation mechanism before changing valuation or historical reports.

## Future calculation outline

A future implementation would:

```text
unresolved_qty = negative stock quantity at sale time
resolved_qty = min(unresolved_qty, later receipt quantity available for reconciliation)
pending_qty = unresolved_qty - resolved_qty
cost adjustment = resolved_qty × (receipt base cost - provisional cost)
```

The adjustment must be an auditable compensating event and must define period recognition, returns, sale deletion and concurrency. This is not a report-only recalculation.

## Required future tests

- Negative sale before any purchase with no prior cost.
- Negative sale with a known average cost.
- Purchase partially/fully covering negative quantity.
- Multiple negative sales and multiple receipts.
- Customer return after reconciliation.
- Sale deletion before/after reconciliation.
- Reports before and after reconciliation.
- Company policy enabled/disabled.
- Concurrency.

No code or migration was added for negative costing in this milestone.
