# Warehouse Unit Awareness Audit

**Status:** Read-only audit complete. Production and adjustment unit integration follows this document.

## 1. Authoritative stock unit

Inventory quantity is always the product base unit:

- `products.base_unit_id` — string unit identifier, e.g. `piece`, `kg`, `capsule`.
- `company_product_stock.stock_quantity` — authoritative per-company balance.
- `inventory_transactions.quantity`, `previous_balance`, `running_balance` — base-unit deltas/balances.
- `inventory_transactions.unit` — snapshot of `products.base_unit_id`.

There is no separate stock-unit column and no global purchase-unit table.

## 2. Alternate units

Two existing, product-scoped conversion sources exist.

### Selling / pack units

- `selling_units` rows belong to a product.
- `selling_units.quantity` is the number of base units in one selling unit.
- `packaging_id` links derived pack rows to `product_packaging`.
- `SaleService` already uses this factor:

```text
base_quantity = packaging_quantity × selling_unit.quantity
```

- `PurchaseService` uses client `purchase_pack_qty`; it does not validate against `selling_units`. This is an existing gap, not a model to copy.

### Measurement units

- `ProductUnitService` owns measurement families and fixed factors.
- `getMeasurementOptions($baseUnitId)` returns allowed options with a factor relative to the product's base unit.
- `ProductUnitService::getConversionFactor()` is currently private, but the returned option already contains the factor.

The frontend has duplicate measurement helpers, but Warehouse must use server-returned options.

## 3. Existing quantity precision

| Value | Precision |
|---|---|
| Stock balances / inventory movement quantity | `decimal(12,2)` |
| Selling / packaging factors | `decimal(12,4)` |
| Purchase pack quantity | `decimal(12,4)` |
| Production entry quantity | `decimal(14,4)` |
| Cost values | `decimal(14,6)` / money `(14,2)` |

Warehouse must normalize stock quantities to 2 decimal places to match Inventory. Entered quantities and conversion factors can retain 4/6 decimals.

## 4. Current production gaps

- `ProductionService` treats request quantity as base units.
- No stock-unit label, unit selector, entered-unit snapshot or factor.
- Unit cost is correctly total / stock quantity, but only when the user manually entered stock units.
- Reversal uses `warehouse_production_entries.quantity`; this is safe once that column is always normalized stock quantity.
- Production table has no entered quantity/unit snapshot.
- Production UI hardcodes “units”.

## 5. Current adjustment gaps

- Warehouse adjustment request accepts only a base-unit number.
- The form displays “units” instead of the product's stock unit.
- `InventoryTransaction` already supports `packaging_name` and `packaging_quantity`, but the Warehouse adjustment path does not populate them.
- No conversion preview.
- `/inventory/adjust` is a separate Retail quick-adjust path; it remains base-unit-only in this task to avoid changing Retail behavior.

## 6. Recommended conversion boundary

Create one product-scoped service:

`App\Domains\Products\Services\ProductQuantityService`

It resolves options from:

1. the product base unit (`factor = 1`),
2. existing `selling_units` rows (`factor = selling_units.quantity`),
3. existing `ProductUnitService::getMeasurementOptions()` for measurement bases.

It returns:

```text
unit_key           base | selling:{id} | measurement:{option_id}
unit_id            stable unit identifier
unit_name          label snapshot
factor             base units per entered unit
```

It normalizes with:

```text
stock_quantity = round(entered_quantity × factor, 2)
```

Warehouse controllers/services call this once. Inventory receives only the normalized stock quantity. Frontend calculations are preview-only.

## 7. Persistence

### Production

Add to `warehouse_production_entries`:

- `entered_quantity decimal(14,4)`
- `entered_unit_key string(100)`
- `entered_unit_id string(50)`
- `entered_unit_name string(100)`
- `conversion_factor decimal(14,6)`
- `stock_unit_id string(50)`

`quantity` remains the normalized stock quantity. Existing rows keep their quantity and are treated as legacy stock-unit entries with null snapshots.

### Adjustments

Use the existing `inventory_transactions.packaging_name` and `packaging_quantity` columns for the entered unit label and entered quantity. The normalized quantity remains `inventory_transactions.quantity`. No new adjustment table or JSON blob.

## 8. Safety rules

- Unit must be one of the server-returned options for the selected company-owned product.
- Client cannot submit a conversion factor.
- Client cannot submit a normalized stock quantity that is trusted.
- Invalid, disabled or cross-product units are rejected server-side.
- Adjustments still validate stock and preserve previous/running balances and idempotency.
- Production reversal continues using the normalized `quantity`.

## 9. Known limitations

- Stock balances still have 2-decimal precision; entered quantities below 0.005 stock units normalize to zero and are rejected.
- `selling_units.quantity` is the canonical pack factor for Warehouse; packaging graphs are not independently re-walked.
- Retail `/inventory/adjust` remains base-unit-only.
- Existing W3 production rows have no entered-unit snapshot; they are interpreted as legacy stock-unit entries.
