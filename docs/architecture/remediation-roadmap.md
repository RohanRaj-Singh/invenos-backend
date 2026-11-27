# Architectural Remediation Roadmap

**Status:** Implemented through the stabilization programme; see `stabilization-final-verification.md`.  
**Rule:** Preserve current business behaviour; do not implement Warehouse in this milestone.

## 1. P0 — Stop correctness leaks first

### Phase 0.1 — Remove mock data from live UI

- Decide backend-only source-of-truth policy.
- Replace live mock-backed pages with Inertia props/endpoints:
  - `ExpenseDetail`
  - `ExpenseCategories`
  - `SalesTrendChart`
  - `PartyReport`
  - return detail pages
- Remove `Mock*` stores and the local transaction orchestrator from `application/bootstrap.ts`, or isolate them behind a development-only prototype flag.
- Remove `live-stats` mock computation from live application context.
- Add regression tests asserting live routes receive server data.

**Why first:** The app currently can display fabricated figures and local-only mutations.

### Phase 0.2 — Retire or isolate the parallel transaction engine

- Mark `TransactionEngine` deprecated in code/docs.
- Decide: delete it, or convert it into a thin adapter over canonical services.
- Remove the private `InventoryService::applyMovement` call.
- Forbid direct `FinancialTransaction` creation outside the Ledger service.
- Add an architecture test that no provider registers incomplete transaction types.

## 2. P1 — Establish domain ownership

### Phase 1.1 — Inventory as sole stock owner

- Make `InventoryService` own all stock movements and stock/cost fields.
- Expose intent methods: receive, issue, return, adjust, transfer.
- Move product opening-stock creation out of `ProductService` into Inventory.
- Move purchase cost/stock updates out of `PurchaseService` into a receiving/costing operation.
- Retire `SaleReturnService`; use `ReturnService`.

### Phase 1.2 — Service contracts that are actually used

- Add only four or five real contracts:
  - Inventory operations.
  - Ledger/cash operations.
  - Sales creation.
  - Purchasing receiving.
  - Reporting query entry points.
- Bind implementations in providers.
- Migrate controllers/extensions to contracts only where it reduces real coupling.
- Replace the comment-only `ServiceContracts.php` or remove it.

### Phase 1.3 — Expense domain

- Implement `ExpenseService` with create/update/delete/category validation and ledger posting.
- Reduce `ExpenseController` to HTTP validation and calls.
- Add service tests before moving HTTP tests.

### Phase 1.4 — Capability registry

- Define capability keys and dependencies.
- Add business profile defaults and company overrides.
- Integrate with existing permissions; do not create a second permission system.
- Gate routes, navigation, dashboard and settings from capabilities.

## 3. P2 — Frontend and reporting modularity

### Phase 2.1 — Typed navigation registry

- One registry for sidebar, mobile, quick actions, settings and dashboard cards.
- Explicit route components; no arbitrary server URLs.
- Disabled capabilities remove entries without broken imports.

### Phase 2.2 — Reporting read boundaries

- Keep report services but define stable query contracts/views.
- Remove duplicate legacy `ReportService` queries after callers migrate.
- Ensure extension reports register through a report registry.

### Phase 2.3 — Events for notifications only

- Add after-commit domain events for notifications/audit/cache.
- Keep stock, cash, balances and commission inside the same synchronous transaction.
- Make listeners idempotent.

## 4. P2/P3 — Database and metadata

- Version and validate JSON settings.
- Add extension tables for Warehouse only when that milestone starts.
- Introduce historical employee/name snapshots where financial identity matters.
- Add module migration naming/tagging.
- Do not introduce EAV without a proven query case.

## 5. P3 — Governance

- Replace `ArchitectureTest` directory checks with targeted rules:
  - Core does not import optional modules.
  - No direct cross-domain writes from extensions.
  - Public contracts are bound.
  - Live pages do not import mock data stores.
- Document module ownership in `docs/architecture`.
- Review dependency graph after each phase.

## 6. Suggested execution order

1. Backend-only live data (P0).
2. Remove/isolate conflicting transaction engine (P0/P1).
3. Inventory ownership + legacy return path (P1).
4. Expense service + real contracts (P1).
5. Capability registry (P1).
6. Navigation/report registries (P2).
7. After-commit notifications (P2).
8. Warehouse extension design/implementation (future).

Each phase should have its own regression tests and should be independently deployable.
