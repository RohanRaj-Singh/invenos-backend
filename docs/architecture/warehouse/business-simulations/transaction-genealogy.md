# Transaction Genealogy Evidence

## Sale genealogy test

`RealWorldSimulationTest::test_transaction_genealogy_links_purchase_sale_and_inventory`

```text
Purchase 100 @ 100
Sale 30 @ 150

Purchase inventory movement:
  type = purchase
  quantity = 100
  reference_type = purchase
  reference_id = purchase.id

Sale inventory movement:
  type = sale
  quantity = -30
  reference_type = sale
  reference_id = sale.id

Sale item:
  cost_price = 100

Financial:
  purchase payout row linked_purchase_id
  sale collection row linked_sale_id
```

**PASS.** The tested documents can be traced from document to stock movement to financial row.

## Sale deletion test

`RealWorldSimulationTest::test_sale_deletion_restores_stock_and_audits_the_lifecycle`

```text
stock 80 -> delete sale -> stock 100
sale soft-deleted
AuditLog Sale.deleted present
```

**PASS** for stock restoration and audit. The cash ledger is reversed by the existing policy; COGS is not a persisted ledger and is report-derived.

## Purchase deletion test

`RealWorldSimulationTest::test_purchase_deletion_after_partial_sale_is_blocked_without_side_effects`

```text
Purchase 100
Sell 40
Stock 60
Attempt purchase deletion
-> rejected before mutation
stock remains 60
sale cost snapshot remains 100
supplier balance unchanged
no new movement
purchase remains active
no deletion audit row
```

**PASS.** The unsafe genealogy branch is now unreachable through ordinary deletion. `REV-` no longer bypasses the inventory guard. Unused purchases still delete successfully; duplicate deletion is rejected.

## Return genealogy

Existing return tests verify:

- Return document → return items.
- Return inventory movements (`sale-return`, `purchase-return`, damage write-off).
- Customer/supplier balance and refund/credit rows.
- Return reversal compensates stock and financial effects.

The return’s COGS effect is not persisted as a separate COGS reversal; report calculations derive profit from sale-item cost and return totals.

## What cannot be traced safely today

- Original purchase quantity consumed by sales after a purchase is deleted.
- Explicit COGS reversal for a partial return.
- Purchase-price changes before the production audit change.
- A deleted sale’s financial meaning beyond soft-delete exclusion and cash reversal.
