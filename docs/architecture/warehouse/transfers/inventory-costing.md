# Transfer Inventory and Costing

## Source

- Transfer unit cost defaults from `CostResolver::unitCost()` in source stock units.
- Warehouse reviews the cost before dispatch.
- Dispatch snapshots the cost on each transfer item.
- `InventoryOperations::recordTransferOut()` deducts the dispatched source quantity.
- Source average cost is not recalculated on issue.
- Cancellation before receipt restores the dispatched quantity at the original transfer cost through `recordTransferCancel()`.

## Destination

- Only the received quantity enters destination inventory.
- Destination quantity = source stock quantity × `destination_unit_factor`.
- Destination unit cost = original transfer unit cost ÷ `destination_unit_factor`.

## Units

Transfers are unit aware. Each line snapshots:

- `entered_quantity`, `entered_unit_key`, `entered_unit_id`, `entered_unit_name`
- `conversion_factor` — entered unit → source stock unit
- `stock_unit_id`, `stock_unit_name` — the source product's authoritative unit
- `destination_unit_id`, `destination_unit_name`, `destination_unit_factor`,
  `destination_unit_cost`

Conversion uses `ProductUnitService`:

- `ProductQuantityService::normalize()` converts the entered unit to the source
  stock unit before any stock movement.
- `ProductUnitService::conversionFactor()` converts the source stock unit into
  the destination product's stock unit, so two companies stocking the same SKU
  in different units (for example kg and g) receive a correct quantity.
- Incompatible units (count vs weight) are rejected with a validation message
  instead of silently receiving the wrong amount.
- Reversal uses the stored `destination_unit_factor` to remove exactly the
  quantity that was added to the destination.
- `InventoryOperations::recordTransferIn()` applies the existing weighted-average policy.
- Damaged/missing/rejected quantities never enter available stock or weighted-average quantity.
- Missing/rejected resolution can restore source stock at original cost or record an explicit source write-off.
- Purchase-cost and selling-price updates are optional, explicit and audited; historical sales are not changed.

## Non-financial treatment

A transfer creates no sale, purchase bill, payable, receivable, cash, expense, revenue or commission entry. Cross-company legal settlement remains deferred.
