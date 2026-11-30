# W3 Progress

**Status:** Implemented and verified in the local workspace. W4 has not started.

## Completed

- Inventory costing audit: `w3-inventory-costing-audit.md`.
- Inventory production receipt and reversal operations.
- Production costing uses the shared weighted-average helper.
- `warehouse_production_entries` table and production inventory enum values.
- `ProductionService` posting, idempotency and guarded reversal.
- Production routes, capability/permission middleware and navigation entry.
- Production list/create/detail pages with live cost preview and confirmation.
- Warehouse dashboard production summary and recent entries.
- Cross-company, server-total, idempotency, reversal and permission tests.
- TypeScript check and production build passed; results are in `w3-final-verification.md`.
- Unit-awareness follow-up: production and Warehouse adjustments now accept supported product units, normalize to the authoritative stock unit, and preserve entered-unit snapshots. See `warehouse-unit-awareness-implementation.md`.

## Deferred

- BOM/raw-material consumption/WIP/stages/machines/scheduling/MRP.
- Lot-based production reversal.
- Separate production report beyond the filtered production history page.
- Production-specific cash postings; labour/utility expenses remain normal Expenses.
