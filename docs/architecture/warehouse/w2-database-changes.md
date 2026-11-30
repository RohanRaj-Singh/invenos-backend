# W2 Database Changes

## Applied

### `inventory_transactions.idempotency_key`

Migration:

`2026_11_27_000013_add_idempotency_to_inventory_transactions.php`

```text
idempotency_key varchar(100) nullable
unique(company_id, idempotency_key)
```

Purpose:

- Prevents duplicate warehouse stock-adjustment submissions.
- Returns the existing inventory transaction for a repeated key.
- Nullable so existing purchase/sale/return movements are unaffected.

### `inventory_transactions.previous_balance`

Migration:

`2026_11_27_000012_add_previous_balance_to_inventory_transactions.php`

```text
previous_balance decimal(12,2) nullable
```

Purpose:

- Record the stock balance immediately before a movement.
- Makes stock adjustments auditable without recomputing from `running_balance - quantity`.
- Historical rows remain null; new movements write the value.
- Inventory remains the only writer.

Application fields:

- Model fillable/cast updated.
- `InventoryService::applyMovement()` writes `previous_balance = $oldStock`.

## Not added

- No production table.
- No transfer/in-transit table.
- No wholesale price field.
- No landed-cost/cost-allocation table.
- No WMS location table.
- No new purchasing/inventory engine.

These are deferred to their approved milestones.
