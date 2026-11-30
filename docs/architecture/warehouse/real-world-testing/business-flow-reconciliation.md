# Warehouse Business Flow Reconciliation

## Flow executed

`tests/Feature/Warehouse/RealWorldSimulationTest.php`

```text
Create Warehouse company
  -> create supplier/customer
  -> create product (piece stock unit, default selling unit)
  -> purchase 100 @ 100, pay 4,000
  -> sell 30 @ 150, receive 2,000
  -> inspect stock, average cost, purchase outstanding, sale outstanding, COGS
```

## Actual persisted result

| Value | Result |
|---|---:|
| Purchased quantity | 100 pieces |
| Purchase total | 10,000 |
| Supplier outstanding | 6,000 |
| Sold quantity | 30 pieces |
| Sale total | 4,500 |
| Customer outstanding | 2,500 |
| Inventory movement cost | 100 per piece |
| COGS snapshot | 100 per piece |
| Gross profit (tested flow) | 1,500 |
| Final stock | 70 pieces |
| Inventory running balance | 70 |
| Inventory average cost | 100 |

This flow reconciles at the stock/movement/COGS/outstanding level.

## Costing flow

```text
Purchase 100 @ 100
Purchase 100 @ 120
-> 200 units
-> weighted average 110
```

The system uses weighted average, not FIFO/LIFO. This is the existing policy and was not changed.

## Production flow

```text
Production: 5 cartons × 20 pieces = 100 pieces
Total production cost: 25,000
Unit cost: 250 / piece
Stock after receipt: 100 pieces
Then sell 20 pieces:
  stock: 80 pieces
  sale COGS snapshot: 250 / piece
```

This confirms production unit normalization and stock-unit costing.

## Returns and payments

The existing return and payment suites pass:

- `tests/Feature/Returns/ReturnServiceTest.php` — restock, non-restock, refund, credit, duplicate completion, reversal, over-return.
- `tests/Feature/Returns/SaleReturnTest.php` and `PurchaseReturnTest.php`.
- `tests/Feature/Payments/PaymentsTest.php` and `PaymentIntegrityTest.php`.

These were not reimplemented; they are cited as existing regression evidence.

## What does not reconcile safely

### Negative stock

An over-sale of 10 against stock 3 produces:

```text
final stock = -7
sale total = 1,500
```

That is not a valid operational balance for the current business model. It is a P0 inventory-integrity failure.

### Zero-cost production

A production entry with all cost components zero posts:

```text
unit_cost = 0
stock = +5
average cost = 0
```

That produces a valuation that cannot support reliable COGS.

### Price automation

No production purchase-price setting or update exists, so a production-oriented company cannot reconcile “production cost” into “purchase price” through the requested policy.

## Reconciliation verdict

- Quantity/stock flow: **reconciles in the tested happy path**
- Purchase/sale outstanding: **reconciles in the tested happy path**
- Unit normalization: **reconciles for production and Warehouse adjustment paths**
- Negative-stock guard: **does not reconcile**
- Zero-cost production: **does not reconcile**
- Full financial reporting: **partial**, with existing report test failures
