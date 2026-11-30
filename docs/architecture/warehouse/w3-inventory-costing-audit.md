# W3 Inventory Costing Audit

**Status:** W3.0 audit complete. Production is not implemented until the W3 code stages.

## 1. Existing costing model

Inventory is the source of truth for quantity and stock-cost state:

- `company_product_stock.stock_quantity`
- `company_product_stock.uncosted_qty`
- `company_product_stock.average_cost`
- `company_product_stock.last_purchase_cost`
- `company_product_stock.status`
- `inventory_transactions` movement ledger
- `products` compatibility stock/cost mirror

`InventoryService::applyPurchaseCost()` updates average cost using:

```text
costed_qty = max(0, stock_quantity - uncosted_qty)
new_average = (costed_qty × old_average + incoming_qty × incoming_unit_cost)
              / (costed_qty + incoming_qty)
```

When no old cost exists:

- Existing positive stock is marked uncosted.
- The incoming unit cost becomes the new average cost.
- This preserves the existing policy that unknown legacy stock is not valued at the new purchase price.

`CostResolver` uses:

1. company stock `average_cost`
2. product `opening_cost`
3. latest purchase line cost
4. legacy `last_purchase_cost` / `default_purchase_cost`
5. null when no reliable cost exists

`InventoryReportService::productCost()` uses the same average/opening/legacy order. Warehouse stock summaries reuse this.

## 2. Existing receipt and movement behavior

- `recordOpeningStock()` opens stock with an adjustment movement.
- `recordPurchase()` increases stock with `type = purchase`.
- `recordSale()` decreases stock with `type = sale`.
- `recordReturn()` records sale/purchase return movements.
- `recordAdjustment()` records adjustment/damage/consumption movements.
- `applyMovement()` locks the product, hydrates the active company’s stock, updates the Product compatibility fields, and writes a company-scoped `inventory_transactions` row.
- Adjustment movements accept an idempotency key and write `previous_balance`.
- Reports read stock quantities from `company_product_stock` and valuation from the same cost fields.

There is **no production receipt operation** and no production movement type.

## 3. Production costing requirements

A production entry must:

- Store four fixed cost components: base, packaging, labour, other.
- Calculate total and unit cost server-side.
- Use the existing weighted-average policy, not a second costing algorithm.
- Apply the production cost to the produced quantity before or with the stock receipt.
- Preserve previous average cost and uncosted quantity for a safe reversal.
- Never write `company_product_stock` or `products` directly from Warehouse code.

## 4. Recommended Inventory API

Extend `InventoryOperations` with:

```php
receiveProduction(
    int $productId,
    float $quantity,
    float $unitCost,
    ?string $reference,
    ?string $user,
    ?string $documentDate,
    ?string $idempotencyKey,
): array;
```

Return the inventory transaction plus the pre-receipt stock/cost snapshot:

```text
transaction
previous_stock_quantity
previous_average_cost
previous_uncosted_qty
```

And:

```php
reverseProduction(
    int $productId,
    float $quantity,
    int $productionInventoryTransactionId,
    ?float $restoreAverageCost,
    float $restoreUncostedQty,
    ?string $reference,
    ?string $notes,
    ?string $user,
    ?string $idempotencyKey,
): InventoryTransaction;
```

The production application service owns the production document and calls these operations inside its DB transaction.

## 5. Valuation decision

Production unit cost enters the **same weighted-average algorithm** as purchase receipts:

- Existing positive costed stock: weighted average.
- Zero stock: production unit cost becomes average cost.
- Existing positive stock with no cost: existing quantity becomes uncosted; production cost applies to produced units.
- Higher/lower production cost: weighted average, not overwrite.
- Undefined/no stock: production cost becomes the value.
- Decimal calculations use the existing decimal precision; totals are rounded to 2 decimals, unit cost to 6 decimals.

Production does **not** overwrite `last_purchase_cost` or `default_purchase_cost`; those remain purchase-oriented fields.

## 6. Reversal decision

Production stock is pooled with other stock. There is no batch/lot identity in the current inventory model, so a blind “remove the produced quantity” is unsafe.

W3 reversal will be conservative:

1. Production entry must be `posted`.
2. Production must not already be reversed.
3. The product’s current stock must be at least the produced quantity.
4. There must be **no later inventory movement** for that product after the production transaction.
5. Inventory restores the pre-production average cost and uncosted quantity using the snapshot.
6. Inventory records a `production-reversal` movement and preserves the original entry/transaction.
7. Any later sale, return, adjustment, purchase or other movement blocks reversal.

This is intentionally stricter than a lot-based system. It prevents unsafe valuation reversal without inventing a lot subsystem in W3.

## 7. Idempotency

Production entries use a company-scoped idempotency key. Inventory production receipts/reversals also receive a deterministic inventory idempotency key:

```text
production:{company_id}:{key}
production-reversal:{company_id}:{production_entry_id}
```

Repeated submissions return the existing entry/transaction and do not post stock twice.

## 8. Test requirements

- Production into zero stock.
- Production into existing costed stock (higher/lower cost).
- Production into uncosted stock.
- Inventory transaction type, reference and previous/resulting balance.
- Duplicate production request.
- Reversal with untouched stock.
- Reversal after subsequent sale/adjustment/purchase → reject.
- Duplicate reversal → reject.
- Cross-company product and entry rejection.
- Warehouse/company authorization.
- Retail regression unchanged.

## 9. Known limitations

- No bills of materials or raw-material consumption.
- No WIP, production stages, machines or scheduling.
- No lot/batch identity.
- Reversal is conservative and cannot be used after any later movement for the product.
- No landed-cost allocation.
