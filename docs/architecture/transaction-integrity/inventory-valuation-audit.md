# Inventory Valuation Audit

**Status:** Audit complete. Positive-adjustment valuation is implemented; negative-inventory valuation remains design-only.

## Current weighted-average policy

`InventoryService::applyIncomingCost()` uses:

```text
costed_qty = max(0, stock_quantity - uncosted_qty)
new_average = (costed_qty × old_average + incoming_qty × incoming_cost)
              / (costed_qty + incoming_qty)
```

When no old average exists, existing positive stock is marked uncosted and the incoming cost becomes the new average. `opening_cost` is used as a fallback old-average source.

## Incoming paths

| Path | Behaviour |
|---|---|
| Purchase | `applyPurchaseCost()` then stock receipt; weighted average updates |
| Production | `receiveProduction()` uses `applyIncomingCost()` |
| Opening stock | With cost: weighted average; without cost: quantity is marked uncosted |
| Positive adjustment | Quantity changes only; average cost is not updated |
| Sale | Stock decreases; `SaleItem.cost_price` is a snapshot from `CostResolver` |
| Sale return | Restock uses original sale-item cost; average cost is not recalculated |
| Purchase return | Stock decreases; current average remains |
| Production reversal | Restores stored previous average/uncosted snapshot |

## Current positive adjustment gap

A positive adjustment increases quantity but does not define whether the new units:

- inherit existing average cost,
- have an operator-entered cost,
- remain uncosted.

With an existing average, the quantity is implicitly valued at that average while the movement carries no cost. With no average, the quantity is effectively unknown but `uncosted_qty` is not increased. This is not explainable enough for a financial report.

## Negative inventory behaviour

- A company can explicitly allow negative stock.
- A negative sale writes a negative movement and can make stock negative.
- `SaleItem.cost_price` is the cost available at sale time; with no evidence it may be zero/unknown.
- A later purchase uses `applyIncomingCost()` with costed quantity clamped to zero, so the new purchase sets average cost from the new receipt. It does not revise the earlier sale’s COGS.
- No provisional-cost or reconciliation ledger exists.
- Customer returns use the original sale-item cost snapshot.
- `CogsReportService` uses sale-item cost snapshots and returned base quantities; it does not reconcile negative-stock provisional costs.

## Settings

Existing company inventory settings:

- `inventory.allow_negative_stock`.
- `accounting.non_restocking_return_cogs`.
- `production.update_purchase_price_from_cost`.

Positive adjustment valuation is not yet configurable; this audit adds a company policy.

## Reports

- `CogsReportService` is the shared COGS calculation.
- Inventory reports use `company_product_stock.average_cost` / uncosted quantity.
- Historical sale costs are snapshots.
- No separate valuation ledger exists.

## Risks

- No true concurrency test for adjustments/purchases/sales.
- Purchase restore after subsequent activity remains an area to re-audit.
- Negative-stock costing is intentionally unresolved.
- Adjustment reason does not currently distinguish surplus vs found stock beyond notes.
