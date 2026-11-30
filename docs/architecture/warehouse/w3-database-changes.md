# W3 Database Changes

**Status:** Applied in the local development database.

## Migration `2026_11_27_000014_create_warehouse_production_entries_table`

Creates `warehouse_production_entries`:

```text
id
company_id                    FK companies, restrict
entry_number                  varchar(50)
product_id                    FK products, restrict
production_date               date
quantity                      decimal(14,4)
base_cost                     decimal(14,2) default 0
packaging_cost                decimal(14,2) default 0
labour_cost                   decimal(14,2) default 0
other_cost                    decimal(14,2) default 0
total_cost                    decimal(14,2)
unit_cost                     decimal(14,6)
previous_stock_quantity       decimal(14,4) nullable
previous_average_cost         decimal(14,6) nullable
previous_uncosted_qty         decimal(14,4) nullable
status                        varchar(20) default posted
inventory_transaction_id      FK inventory_transactions, nullOnDelete
idempotency_key               varchar(100) nullable
created_by                    FK users, nullOnDelete
posted_at                     timestamp nullable
reversed_at                   timestamp nullable
reversed_by                   FK users, nullOnDelete
reverse_reason                text nullable
notes                         text nullable
created_at / updated_at
```

Indexes:

- `wpe_company_entry_unique`: unique `(company_id, entry_number)`.
- `wpe_company_idempotency_unique`: unique `(company_id, idempotency_key)`.
- `wpe_company_status_index`: `(company_id, status)`.
- `wpe_company_product_date_index`: `(company_id, product_id, production_date)`.

The `previous_*` columns are the minimum snapshot needed to restore the prior weighted-average state during a safe reversal. They are not a second costing system.

## Migration `2026_11_27_000015_extend_inventory_types_for_production`

Adds `production` and `production-reversal` to `inventory_transactions.type`.

## Migration `2026_11_27_000016_add_unit_snapshot_to_warehouse_production_entries`

Adds nullable unit-awareness snapshots:

```text
entered_quantity      decimal(14,4) nullable
entered_unit_key      varchar(100) nullable
entered_unit_id       varchar(50) nullable
entered_unit_name     varchar(100) nullable
conversion_factor     decimal(14,6) nullable
stock_unit_id         varchar(50) nullable
```

`quantity` remains the normalized stock quantity. Existing W3 rows keep their quantity and are documented as legacy stock-unit entries with no entered-unit snapshot.

## Preservation rules

- No existing table or column is dropped or rewritten.
- Posted production history is preserved; reversal changes status and records the actor/reason.
- Inventory stock and costs still live in `company_product_stock` / `products` through `InventoryService`.
- The production table does not store JSON for quantities, costs, status or inventory references.
