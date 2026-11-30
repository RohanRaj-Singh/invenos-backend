# P0 Purchase Reversal Audit

**Status:** Audit complete; remediation implemented in the same working tree.

## 1. Unsafe path

Purchase deletion is reached through:

```text
DELETE /purchases/{id}
  -> PurchaseController::destroy()
  -> RecordLifecycleService::delete()
  -> PurchasePolicy::canDelete()
  -> PurchasePolicy::executeDelete()
  -> InventoryService::recordAdjustment(quantity: -originalQuantity, reference: REV-...)
```

`PurchasePolicy::canDelete()` previously checked only:

- the purchase was not already deleted;
- completed returns did not reference it.

It did not check whether the purchase’s stock had been consumed.

`InventoryService::applyMovement()` treated any `REV-` reference as a reversal and bypassed negative-stock protection. Therefore:

```text
Purchase 100 @ 100
Sale 40
Current stock 60
Delete purchase -> quantity -100
Final stock -40
```

The sale’s `SaleItem.cost_price` and existing COGS were not touched.

## 2. Why aggregate stock is not enough

Weighted-average costing does not identify which purchase supplied a later sale. A positive aggregate stock after a later purchase does not prove that an earlier purchase is unconsumed. The safe eligibility test must be based on historical dependency, not `current stock >= purchase quantity`.

## 3. Existing dependencies

- `purchase_bills` and `purchase_bill_items` identify the document.
- `inventory_transactions` records purchase receipts with `reference_type = purchase`, `reference_id = bill.id`.
- `sales`/`sale_items` preserve base quantity and cost snapshots.
- `return_models` and return inventory movements may depend on the purchase.
- `financial_transactions` link payments/payables through `linked_purchase_id` and supplier balance.
- `audit_logs` records lifecycle events.
- `PurchasePolicy` runs inside `RecordLifecycleService::delete()`’s database transaction.

## 4. Chosen policy

Ordinary purchase deletion is allowed only when:

1. the purchase is not already deleted;
2. no supplier-return document references it;
3. every product receipt from this purchase has no later inventory transaction for that product.

The third check is deliberately conservative:

- Any later sale, production, adjustment, later purchase, return, or other movement blocks deletion.
- Own multiple receipt lines for the same product in the same bill do not block each other.
- A later purchase cannot “prove” the earlier purchase is unused under weighted average.
- The current stock level is not used as proof.

If blocked, no inventory movement, payment reversal, supplier balance change, soft delete or success audit is allowed.

## 5. Inventory safeguard

The reference string `REV-` no longer authorizes negative stock. All stock-decreasing adjustments now go through the same company-policy guard. Lifecycle policies must prove safety before calling Inventory.

## 6. User-facing behavior

The purchase detail page receives:

```text
lifecycle.can_delete
lifecycle.delete_blocker
```

A blocked purchase shows an amber “Deletion unavailable” explanation and hides the delete action. The controller also returns a clear validation/redirect error for direct requests.

## 7. Risks

- The policy is more restrictive than strictly necessary: a later purchase of the same product blocks deletion even if the original may be unconsumed.
- Weighted-average costing cannot support purchase-specific reconstruction without lots or a controlled correction engine.
- Restoring a deleted purchase is still a separate lifecycle action and should be re-audited before being exposed broadly.

## 8. Deferred

- P1 partial-return COGS correction.
- Negative-inventory cost reconciliation.
- Physical stock-count UX.
- True concurrent-writer proof.
