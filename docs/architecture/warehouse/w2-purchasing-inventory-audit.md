# W2 Purchasing and Inventory Audit

**Status:** W2.0 audit complete. Read-only findings plus the approved W2 receiving decision.

## 1. Current purchase lifecycle

`PurchaseService::create()` is the canonical path:

1. Validates supplier and products.
2. Calculates subtotal, discount, totals and payment status.
3. Creates `purchase_bills` and `purchase_bill_items`.
4. Calls `InventoryService::applyPurchaseCost()` for each line.
5. Calls `InventoryService::recordPurchase()` for each line.
6. Applies supplier balance (`PartyBalance::apply`).
7. Posts initial payment and invoice memo through `CashLedgerService`.
8. Dispatches `PurchaseReceived` after commit.

The frontend purchase form always sends `status: received`; the database also accepts `pending`.

## 2. Current inventory posting behavior

- Stock is posted immediately during purchase creation.
- `purchase_bills.status` does **not** gate stock posting.
- A `pending` purchase still increases stock and supplier payable.
- There is no receiving document, partial receipt, received quantity or receipt history.
- Inventory writes go through `InventoryService` and `company_product_stock`.
- Purchase item `unit_cost_base` is calculated from purchase pack cost; Inventory uses it for weighted average cost.

## 3. Current financial posting behavior

- Supplier payable increases by the purchase total.
- Initial payment creates an idempotent `payout` row with `event_key = purchase-initial:{id}`.
- Invoice memo creates an `invoice` row with `event_key = purchase-invoice:{id}`.
- `CashLedgerService` protects against repeated cash events.
- Purchase deletion/restore is handled by `RecordLifecycleService` and reverses/reposts inventory and ledger entries.
- Purchase returns use the canonical `ReturnService`.

## 4. Existing defects and risks

1. **Status is not authoritative.** `pending` still posts stock and payable.
2. **No partial receiving.** A supplier delivery cannot be recorded in batches.
3. **No receipt history.** The inventory transaction is the only evidence of receipt.
4. **Purchase editing is limited.** There is no safe edit workflow for a stock-posted purchase; correction is through returns/lifecycle.
5. **Receiving costs are absent.** Freight/packaging/labour cannot be allocated to stock value.
6. **Inventory quantities are only available after purchase creation.** A pending/draft purchase has no explicit “not received” state.
7. **Purchase return behavior depends on the original document and inventory movement**, which is appropriate but must be preserved.

## 5. Retail compatibility

Existing Retail users rely on the current one-step behavior:

- Select supplier and products.
- Record purchase.
- Stock is immediately available.
- Payable and initial payment are posted.

Changing this default would be a behavioural regression. Retail must keep immediate receipt.

## 6. W2 receiving decision

**Chosen model for W2: immediate receipt.**

- Retail and Warehouse purchases continue through the canonical `PurchaseService`.
- A purchase created by the normal form is received in the same transaction.
- Inventory remains the only stock writer.
- No partial receiving or receiving document is introduced in W2.
- The existing `pending` status is treated as a legacy/status label only; it does not currently suppress stock. This limitation is documented rather than silently reinterpreting existing data.

**Deferred:** staged/partial receiving. It requires a receipt quantity model, receiving history, duplicate/idempotency rules and a migration strategy. It should be a separate approved milestone.

## 7. Required W2 changes

- Keep `PurchaseService` canonical.
- Add no second purchase or inventory engine.
- Add Warehouse stock overview and reports using existing read services.
- Make stock adjustments auditable through Inventory.
- Keep Retail purchase behavior unchanged.
- Defer additional-cost allocation until the cost/accounting model is approved.

## 8. Test coverage gaps

Existing coverage should be extended for:

- Warehouse overview metrics are company-scoped.
- Stock adjustments create an inventory transaction with previous/resulting balance, reason, user and timestamp.
- Unauthorized users cannot adjust stock.
- Warehouse dashboard uses real backend data.
- Purchase creation still posts stock exactly once.
- Purchase rollback still rolls back stock and ledger.
- Cross-company stock/product access remains rejected.
- Existing Retail purchase tests remain green.

## 9. W2 exclusions

No production entries, transfers, in-transit stock, wholesale pricing, wholesale sales, landed-cost allocation, WMS locations or manufacturing are part of W2.
