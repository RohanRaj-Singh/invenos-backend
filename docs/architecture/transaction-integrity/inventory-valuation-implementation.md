# Inventory Valuation Implementation

## Audit result

- Weighted-average costing remains authoritative.
- Purchases, production and costed opening stock use `applyIncomingCost()`.
- Negative adjustments/returns consume stock without inventing cost.
- Positive adjustments previously changed quantity without a defined valuation policy.
- Negative inventory remains operationally supported but has unresolved historical COGS.

## Implemented policy

Setting:

```text
accounting.positive_adjustment_valuation
  average  (default)
  enter_cost
  uncosted
```

### `average`

- Existing average is retained.
- The added quantity is recorded at that average on the inventory movement.
- If no average exists, the added quantity becomes uncosted instead of being assigned zero.

### `enter_cost`

- Warehouse adjustment requires a positive cost per stock unit.
- Inventory applies the existing weighted-average formula:

```text
costed_qty = max(0, stock_quantity - uncosted_qty)
new_average = (costed_qty × old_average + added_qty × entered_cost)
              / (costed_qty + added_qty)
```

- The movement records the entered cost.

### `uncosted`

- Quantity increases.
- `uncosted_qty` increases by the normalized stock quantity.
- Average cost is unchanged.

## Scope and safeguards

- Only positive `adjustment` movements use the policy; returns, purchases, production and negative adjustments keep their existing paths.
- Quantity normalization uses the existing Warehouse unit service.
- Policy is read server-side; the client cannot choose a different valuation policy.
- Idempotency is checked before valuation mutation, so a duplicate request cannot apply cost twice.
- No historical movement is edited.
- Settings are company-scoped and validated against the allowlist.

## UI

Inventory → Returns & accounting controls the policy. Warehouse adjustments show:

- current stock and average when available;
- cost input only for `enter_cost` positive additions;
- valuation preview or a pending/uncosted warning;
- resulting stock.

## Deferred

- Negative-inventory provisional costing/reconciliation.
- Reason-dependent positive adjustment policies.
- Separate damaged disposition; current schema only has `restock`.
- Closed-period return accounting.
- Concurrency stress tests.
- Purchase restore re-audit after subsequent activity.

## Files

- `app/Domains/Contracts/InventoryOperations.php`
- `app/Domains/Inventory/Services/InventoryService.php`
- `app/Http/Controllers/WarehouseController.php`
- `resources/js/Pages/warehouse/Adjustments.tsx`
- `app/Domains/Settings/Services/SettingService.php`
- `app/Http/Requests/Settings/UpdateSettingsRequest.php`
- `resources/js/Pages/Company/Settings/Category.tsx`
- `tests/Feature/Warehouse/PositiveAdjustmentValuationTest.php`
- No schema migration was needed for the setting; JSON settings store already supports it.
