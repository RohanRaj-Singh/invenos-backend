# W3 Production Lifecycle

## Posting

```text
Production page
  -> POST /warehouse/production
  -> capability warehouse.production
  -> permission warehouse.production.create
  -> ProductionService::create()
       lock/validate company-owned, active, inventory-tracked product
       resolve supported product unit (base / selling / measurement)
       stock_quantity = round(entered_quantity × factor, 2)
       total = base + packaging + labour + other
       unit = total / stock_quantity
       create posted entry with entered-unit + stock-unit snapshots
       InventoryService::receiveProduction()
         weighted-average cost update
         stock receipt
         inventory transaction type production
       store inventory reference + prior cost snapshot
       afterCommit ProductionPosted
```

The server ignores any client-supplied total, unit cost or normalized stock quantity.

## Unit awareness

Supported units are resolved from the product's existing base unit, `selling_units` factors and `ProductUnitService` measurement options. The production record stores the entered quantity, unit key/ID/name, conversion factor and stock-unit ID as snapshots. `quantity` and `unit_cost` are always normalized stock quantity and cost per stock unit.

Example: 5 Cartons × 20 Pieces = 100 Pieces. A PKR 25,000 total is PKR 250 per piece, not PKR 250 per carton.

## Inventory valuation

Production uses the same weighted-average policy as purchases:

```text
new_average = (costed_qty × old_average + produced_qty × production_unit_cost)
              / (costed_qty + produced_qty)
```

With zero costed stock, the production unit cost becomes the average. Existing uncosted stock remains uncosted. Production does not change `last_purchase_cost` or `default_purchase_cost`.

## Reversal

```text
Production detail
  -> POST /warehouse/production/{entry}/reverse
  -> capability warehouse.production
  -> permission warehouse.production.reverse
  -> ProductionService::reverse()
       entry must be posted and not already reversed
       InventoryService::reverseProduction()
         current stock >= normalized produced quantity
         no later inventory movement exists for the product
         subtract normalized produced quantity
         restore prior average cost and uncosted quantity
         write inventory type production-reversal
       mark entry reversed + actor/reason/time
```

Reversal is intentionally conservative. The current Inventory model has no lot identity, so a later sale, adjustment, purchase, return or other movement blocks reversal even if the remaining quantity would cover it. This avoids removing stock or cost that no longer represents the production receipt.

## Idempotency

- Production key: unique `(company_id, idempotency_key)`.
- Inventory key: `production:{company_id}:{key}`.
- Reversal key: `production-reversal:{company_id}:{production_entry_id}`.
- A duplicate request returns the existing record and does not post stock again.

## Failure behavior

The production entry and Inventory receipt/reversal share a DB transaction. If Inventory rejects the operation, the production status/stock/cost changes roll back together.

## Reporting

The production list is company-scoped and displays posted and reversed entries. Dashboard “this month” totals use posted entries only; reversed entries remain visible in history.
