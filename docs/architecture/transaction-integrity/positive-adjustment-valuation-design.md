# Positive Adjustment Valuation Design

## Policy options

| Setting value | Behaviour |
|---|---|
| `average` (default) | Added quantity inherits the current average cost. If no average exists, quantity becomes uncosted rather than receiving a fabricated zero cost. |
| `enter_cost` | Operator must enter a positive unit cost; Inventory applies the existing weighted-average formula. |
| `uncosted` | Quantity increases and `uncosted_qty` increases; no invented valuation. |

Setting key:

```text
accounting.positive_adjustment_valuation
```

Company-scoped, default `average`, server-validated allowlist. The setting affects new positive stock adjustments only; it does not rewrite existing average costs or historical movements.

## Why not reason-dependent initially

Invenos adjustment reasons are free-form/limited and do not describe economic acquisition reliably. A physical count surplus may inherit average, while found stock may have a known cost. Without a dedicated disposition/acquisition schema, a reason-dependent policy would be guesswork. The operator can choose `enter_cost` at transaction level when the setting permits it.

## Behaviour by quantity direction

- Positive adjustment: policy applies.
- Negative adjustment: consumes existing quantity/valuation; no incoming cost.
- Zero: rejected by existing validation.
- Non-adjustment movements (returns, production, purchases) are unchanged.

## Formula for `enter_cost`

```text
costed_qty = max(0, stock_quantity - uncosted_qty)
new_average = (costed_qty × old_average + added_qty × entered_cost)
              / (costed_qty + added_qty)
```

The adjustment transaction records the entered base-unit cost. Quantity is normalized to stock units by the existing adjustment route.

## Historical integrity

The resulting average cost and movement are persisted at the time of adjustment. Changing the company policy later does not rewrite the inventory transaction, sale-item snapshots, or the resulting average. No adjustment-policy snapshot column is needed because the financial effect is already materialized in the movement/average at completion.

## UI

Warehouse adjustments show the selected company policy and require a cost input only for `enter_cost` positive adjustments. `average` and `uncosted` explain their effect before confirmation. The backend remains authoritative.

## Deferred

- Per-reason default policies.
- Separate acquisition-cost document for found stock.
- Negative-inventory provisional costing.
- Cash/accrual policy interactions.
