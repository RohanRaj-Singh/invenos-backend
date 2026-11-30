# W2 Progress

**Status:** Complete with documented limitations. Final verification recorded in `w2-final-verification.md`.

## Completed

- W2.0 purchasing/inventory audit.
- Immediate-receipt decision documented.
- Warehouse dashboard at `/warehouse`.
- Warehouse reports at `/warehouse/reports`.
- Warehouse stock adjustments at `/warehouse/adjustments`.
- Warehouse navigation entries, capability/permission-gated.
- Adjustment audit fields `previous_balance` and `idempotency_key`.
- Authenticated user attribution on adjustments.
- Company-scoped product validation for adjustments.
- Warehouse dashboard uses `InventoryReportService`, `InventoryService`, purchases and inventory movements.
- Warehouse report uses existing read model; no writes.
- Focused W2 tests created.

## Deferred

- Staged/partial purchase receiving.
- Receiving-cost/landed-cost allocation.
- Production entries.
- Transfers.
- Wholesale pricing/sales.
- WMS locations.
- Additional Warehouse reports beyond the existing stock/movement/valuation read model.

## Known limitation

`PurchaseService` posts stock immediately, including for legacy `pending` purchases. W2 preserves this for Retail compatibility and does not introduce a receiving subsystem. This is documented in `w2-purchasing-inventory-audit.md`.

## Verification

- Warehouse focused tests: **9 passed**.
- Full backend suite: **607 passed, 8 failed** — all eight are the documented pre-existing baseline.
- TypeScript: passed.
- Production build: passed.
- Migrations applied: previous-balance and adjustment-idempotency migrations.
- `git diff --check`: no whitespace errors.

## Work remaining

None for W2. W3 must not begin without explicit approval.
