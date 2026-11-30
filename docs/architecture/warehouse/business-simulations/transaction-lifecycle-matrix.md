# Transaction Lifecycle and Genealogy Matrix

## Lifecycle support

| Transaction | Create | Edit | Delete | Cancel | Reverse | Restore | Return |
|---|---|---|---|---|---|---|---|
| Purchase | Yes | No supported ledger edit | Yes only when no later inventory movement; otherwise blocked | No separate cancel | Compensating delete | Yes | Yes |
| Sale | Yes | No | Yes | No separate cancel | Compensating delete | Yes | Yes |
| Production | Yes | No | No | No | Yes, guarded | No | No |
| Adjustment | Yes | No | No | No | Compensating adjustment | No | No |
| Payment | Yes | No | Yes/reverse via ledger | No | Yes, once | No | Refund/credit |

## Genealogy — purchase

```text
PurchaseBill
  ├── PurchaseBillItem
  ├── InventoryTransaction (reference = invoice_ref, reference_type = purchase, reference_id = bill.id)
  ├── FinancialTransaction (linked_purchase_id, invoice/payout rows)
  ├── Supplier current_balance
  └── ReturnModel / purchase-return inventory movements
```

Verified in `RealWorldSimulationTest::test_transaction_genealogy_links_purchase_sale_and_inventory`.

## Genealogy — sale

```text
Sale
  ├── SaleItem (base quantity + cost snapshot)
  ├── InventoryTransaction (reference = invoice, reference_type = sale, reference_id = sale.id)
  ├── FinancialTransaction (linked_sale_id, invoice/collection rows)
  ├── Customer current_balance
  └── ReturnModel / sale-return and damage movements
```

Verified in the same test.

## Genealogy — deletion

Sale deletion test:

```text
Sale soft-deleted
  ├── compensating stock adjustment
  ├── customer balance decrement
  ├── cash rows reversed through CashLedgerService
  └── AuditLog event Sale.deleted
```

Purchase deletion test (safe path only):

```text
Unused purchase soft-deleted
  ├── compensating stock adjustment (-original quantity)
  ├── supplier balance decrement
  ├── cash rows reversed
  └── AuditLog event PurchaseBill.deleted

Consumed purchase:
  └── rejected before any mutation; no movement, balance change, or soft delete
```

## Relationship verification

- Purchase movement links to the bill through `reference_type` and `reference_id`.
- Sale movement links to the sale through `reference_type` and `reference_id`.
- Financial rows link through `linked_purchase_id` / `linked_sale_id`.
- Sale items preserve `base_quantity` and `cost_price`.
- Return documents use morph references and return inventory movements.
- The application can explain the tested happy path; it cannot explain a purchase deletion after stock consumption because the resulting negative balance has no economic source.

## Missing genealogy

- No formal `transaction_id` graph for all return sub-effects beyond references.
- No purchase-price history.
- No explicit COGS ledger/reversal row.
- Historical purchase deletion does not preserve an “original received quantity” reconciliation state.
