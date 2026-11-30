# P0 Purchase Reversal Implementation

## Behavior change

Ordinary purchase deletion is now gated by a conservative dependency check.

### `PurchasePolicy::deletionBlocker()`

The policy returns a clear reason when deletion is unsafe.

Checks:

1. Purchase is not already soft-deleted.
2. No `ReturnModel` references the purchase as `purchase_bill`.
3. No legacy `purchase-return` inventory movement uses the invoice reference.
4. For each product receipt belonging to this purchase, no later inventory transaction exists for that product after the purchase’s last own receipt transaction.

The check does not use current aggregate stock as evidence of safety.

### `PurchasePolicy::canDelete()`

Calls the blocker and throws an `InvalidArgumentException` with the user-facing reason. This happens before `executeDelete()` and before the lifecycle transaction mutates anything.

### `PurchasePolicy::executeDelete()`

The existing compensating adjustment, supplier balance reversal, cash reversal, invoice removal, soft delete and audit event remain. The new guard prevents reaching this path when stock has later dependencies.

### Inventory safeguard

`InventoryService::applyMovement()` no longer treats a `REV-` reference as authorization to go negative. The same company/product negative-stock policy applies to every stock decrease. The only explicit bypass remains the existing service-level `bypassStockCheck` parameter used by intentional business flows.

The production reversal path uses its own explicit reversal implementation and remains guarded by its later-movement rule.

### Purchase detail UI

`PurchaseController::show()` supplies:

```text
lifecycle.can_delete
lifecycle.delete_blocker
```

`PurchaseDetail.tsx` hides the delete action and displays the reason when blocked. The direct DELETE endpoint still returns the same actionable error.

## Transaction boundaries

`RecordLifecycleService::delete()` already wraps the policy’s delete and audit write in a DB transaction. The eligibility check happens before the transaction; if a race creates a later movement after the check, Inventory’s own guard rejects the negative adjustment and the transaction rolls back.

## No schema changes

No migration was needed. The authoritative relationships already exist in `inventory_transactions`, `purchase_bills`, `return_models`, `financial_transactions`, and `audit_logs`.

## Preserved behavior

- Unused purchases can still be deleted.
- Supplier payments are reversed once by the existing ledger path for permitted deletion.
- Supplier balances are not touched for rejected deletion.
- Sale COGS snapshots are never rewritten by purchase deletion.
- Negative-stock sales continue to follow the company setting.
- P1 return-COGS reporting was not changed.
