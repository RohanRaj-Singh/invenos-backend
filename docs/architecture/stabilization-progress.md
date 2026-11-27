# Stabilization Progress

**Baseline:** `variation/clothing-erp` at `405b960`  
**Status:** Complete — see `stabilization-final-verification.md`.

## Completed

| Task | Evidence |
|---|---|
| Reviewed all eight source documents | `architecture-overview`, `architecture-audit-2026-11`, `coupling-dependency-register`, `extensibility-architecture-proposal`, `database-extensibility-assessment`, `remediation-roadmap`, `warehouse-readiness-assessment`, `adr-architecture-stabilization` |
| Live live-data removal | Expense pages, dashboard trend, party report, return details, return workflow, POS customer selector |
| Mock application isolation | Removed from live `AppLayout`; `bootstrapApplication()` throws outside development |
| Retired TransactionEngine | `process()` throws; no live domain imports it |
| Real contracts | `InventoryOperations`, `LedgerOperations`; bound in `AppServiceProvider` |
| Inventory ownership | Opening stock, purchase cost, sale uncosted stock, returns, archived-product movement |
| Legacy return paths | Canonical controller/list/show; legacy services request inventory movements |
| Expense domain | `ExpenseService` owns create/update/delete/category/cash posting |
| Capability registry | Config definitions, company overrides, dependency validation, route middleware, Inertia exposure |
| Frontend navigation registry | `Sidebar` and `BottomNav` use typed registry |
| After-commit events | Sale, Purchase, Return, Payment, Expense events scheduled after commit |
| Architecture tests | Contracts, stock ownership, retired engine, live-page mock imports, navigation registry |

## Tests executed

- `tests/Feature/Inventory`, `Products`, `Purchases`, `Sales`, `Returns`: **103 passed, 1 pre-existing failure** (`insufficient stock rejected` expectation).
- `tests/Feature/Company/CompanyCapabilityTest`, `Expenses/ExpenseServiceTest`, `Architecture/ArchitectureTest`: **12 passed**.
- Final targeted inventory/products/architecture/capability/expense batch: **86 passed**.
- Final full suite: **586 passed, 8 failed**. All eight match the documented pre-existing baseline; the archived-product regression was fixed.
- Frontend `npx tsc --noEmit`: passed.
- Frontend `npm run build`: passed.
- `php artisan migrate --force`: applied `2026_11_27_000010_create_company_capabilities_table`.

## Remaining / deferred

- P2 reporting read-model extraction: reports remain read-only query services with direct table reads. Deferred; not a Warehouse blocker because no extension writes through reports.
- P2 god-model decomposition: `Company` still exposes broad relations. Deferred until a concrete extension consumer requires narrower queries.
- P2 JSON schema versioning: settings remain existing JSON configuration; no transactional data moved to JSON.
- P3 UI polish and full capability administration screen: registry and server enforcement exist; no new admin UI requested.
- Final full-suite rerun: complete.

## Blockers

None. The remaining P2 items are documented accepted deferrals and do not block Warehouse.
