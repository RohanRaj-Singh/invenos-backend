# Warehouse Unit Awareness Implementation

**Status:** Production and Warehouse stock adjustments are unit-aware. Inventory remains the sole stock writer.

## 1. Conversion boundary

`App\Domains\Products\Services\ProductQuantityService` is the only new normalization boundary.

It resolves supported units from existing data:

- Product base unit via `products.base_unit_id`.
- Existing `selling_units.quantity` factors.
- Existing `ProductUnitService::getMeasurementOptions()` for weight/volume/length bases.

It does not read or write a second unit table, accept client factors, or call Inventory internals.

Server normalization:

```text
stock_quantity = round(entered_quantity × factor, 2)
```

Inventory still receives base-unit quantities only.

## 2. Supported unit keys

- `base` — the product's stock unit.
- `selling:{id}` — an existing `selling_units` row.
- `measurement:{option_id}` — an existing measurement option such as `measurement:__custom_gram`.

Base-equivalent selling units are hidden when they have factor 1 and the base unit ID, so the picker does not show duplicate “Piece” entries.

## 3. Production changes

- `ProductionService::create()` accepts an optional `unitKey`, resolves the product unit, and normalizes before cost/inventory work.
- `unit_cost = total_cost / normalized_stock_quantity`.
- Production records store:
  - `quantity` — normalized stock quantity.
  - `entered_quantity`, `entered_unit_key`, `entered_unit_id`, `entered_unit_name`.
  - `conversion_factor`, `stock_unit_id`.
- `unit_cost` remains cost per stock unit.
- `cost_per_entered_unit` is derived for display, not used for valuation.
- Reversal uses the stored normalized `quantity`, unchanged from W3.
- Existing W3 entries have null unit snapshots and are treated as legacy stock-unit entries.

## 4. Adjustment changes

- Warehouse adjustment requests accept optional `unit_key`.
- The controller normalizes once through `ProductQuantityService`.
- The signed normalized stock quantity goes to `InventoryService::recordAdjustment()`.
- Inventory transactions store the entered quantity/unit in existing `packaging_quantity` / `packaging_name`; `quantity` remains normalized stock units.
- Previous/running balances remain Inventory-owned.
- Reasons, loss-direction rules, idempotency, company scoping, and stock checks are unchanged.
- Retail `/inventory/adjust` remains base-unit-only and unchanged.

## 5. Frontend changes

- Production create page: product selector, unit selector, live conversion preview, entered quantity, stock quantity, cost per stock unit, and cost per entered unit where relevant.
- Production list/detail: stock quantity plus entered unit history.
- Warehouse adjustments: current stock in the product unit, unit selector, live normalized/resulting stock, and entered-unit history.
- Dashboard production recent entries show product stock units; the previous mixed-unit “units this month” total was removed.

## 6. Precision

- Entered quantity: 4 decimals.
- Conversion factor: 6 decimals.
- Normalized stock quantity: 2 decimals, matching `company_product_stock` and `inventory_transactions`.
- Money: 2 decimals; stock unit cost: 6 decimals.

## 7. Database

Migration `2026_11_27_000016_add_unit_snapshot_to_warehouse_production_entries` adds nullable unit snapshot columns to production entries. No existing migration is rewritten. No JSON is used for quantity, conversion, cost or status.

## 8. Known limitations

- Stock precision is 2 decimals; an entered amount converting below 0.005 stock units is rejected.
- W3 records created before this migration have no entered-unit snapshot.
- Retail quick adjustments remain base-unit-only.
- `selling_units.quantity` is used as the pack conversion; Warehouse does not re-walk packaging graphs independently.
