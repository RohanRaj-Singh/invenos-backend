# W2 Final Verification

**Branch:** `variation/clothing-erp`  
**HEAD:** `2f276ab`  
**Commit:** none created  
**Scope:** Warehouse operational foundation only.

## 1. Implemented

### Warehouse dashboard

- Route: `GET /warehouse`
- Capability: `warehouse.core`
- Permission: `warehouse.view`
- Backend data:
  - `InventoryReportService::stockSummary`
  - `InventoryService::getLowStock`
  - `InventoryService::getMovements`
  - recent purchases
  - recent adjustment movements
- Real company-scoped data; no mocks.
- Mobile-friendly cards/tables using existing UI primitives.

### Warehouse reports

- Route: `GET /warehouse/reports`
- Guards: `warehouse.core`, `reports.core`, `reports.view`, `warehouse.reports.view`
- Read-only stock summary, period movement, product rows, low stock and valuation.
- Uses `InventoryReportService`; no writes.

### Stock adjustments

- Routes: `GET|POST /warehouse/adjustments`
- Capability: `warehouse.core`
- Permission: `warehouse.view` + `inventory.adjust_stock`
- Product validation is company-scoped and rejects archived products.
- All stock changes go through `InventoryService::recordAdjustment`.
- Records:
  - previous balance
  - signed adjustment quantity
  - resulting running balance
  - reason/notes
  - user
  - timestamp/reference
  - inventory transaction
- Duplicate submissions are prevented by a company-scoped idempotency key.
- Damaged/lost reasons force a negative stock movement.

### Purchasing/receiving

- No second purchasing engine.
- Existing `PurchaseService` remains canonical.
- W2 preserves immediate receipt for Retail and Warehouse.
- A focused test confirms a Warehouse purchase posts stock exactly once.
- Staged/partial receiving remains deferred and documented.
- Landed-cost allocation remains deferred and documented.

### Navigation

- Warehouse entry added to the typed navigation registry.
- Child entries:
  - Warehouse reports
  - Stock adjustments
- Visibility is capability/permission driven.
- Retail companies do not see or access the Warehouse shell.

### Database

Applied migrations:

- `2026_11_27_000012_add_previous_balance_to_inventory_transactions`
- `2026_11_27_000013_add_idempotency_to_inventory_transactions`

No transfer, production, wholesale, WMS or landed-cost tables were added.

## 2. Verification

| Check | Result |
|---|---|
| Warehouse focused tests | **9 passed** |
| Full backend suite | **607 passed, 8 failed** |
| New W2 regression | None |
| Failures | All 8 are the documented pre-existing baseline |
| TypeScript (`tsc --noEmit`) | Passed |
| Production build | Passed |
| Migrations | Applied |
| `git diff --check` | No whitespace errors |

Pre-existing failures remain:

1. Branding HTTP update.
2. Branding requires name.
3. Dashboard report shape.
4. Database sale cascade expectation.
5. Example route auth redirect.
6. Profile account deletion.
7. Report inventory shape.
8. Sales insufficient-stock expectation.

## 3. Retail preservation

- Existing Retail navigation and permissions are unchanged.
- Retail companies cannot access `/warehouse` (capability gate).
- Purchase creation still uses `PurchaseService` and posts stock immediately.
- No stock, ledger or sales workflow was replaced.
- Existing inventory/product/purchase tests remain green.

## 4. Known limitations

- Immediate receiving only; no partial/staged receiving.
- Legacy `pending` purchase status does not suppress stock posting.
- No landed-cost allocation.
- No Warehouse production, transfer or wholesale workflows.
- No WMS locations.
- Warehouse reports reuse existing read models rather than a separate report registry.

## 5. Verdict

**W2 COMPLETE WITH DOCUMENTED LIMITATIONS.**
