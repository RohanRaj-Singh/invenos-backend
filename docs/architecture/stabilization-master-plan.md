# Stabilization Master Plan

**Baseline:** `variation/clothing-erp` at `405b960`  
**Status:** Complete — final verification in `stabilization-final-verification.md`.  
**Source documents:** `architecture-overview.md`, `architecture-audit-2026-11.md`, `coupling-dependency-register.md`, `extensibility-architecture-proposal.md`, `database-extensibility-assessment.md`, `remediation-roadmap.md`, `warehouse-readiness-assessment.md`, `adr-architecture-stabilization.md`.

## 1. Preserved decisions

- ADR-001: modular monolith.
- ADR-002: `SaleService`, `PurchaseService`, `ReturnService` are canonical.
- ADR-003/011: Inventory exclusively owns stock and stock-cost writes.
- ADR-004: internal capability registry, no plugin marketplace.
- ADR-005: relational transactions, validated/versioned JSON configuration.
- ADR-006: synchronous invariants, after-commit events only for secondary work.
- ADR-007: one typed frontend navigation registry.
- ADR-008/009: Warehouse is a future optional extension; disabled extensions retain history.
- ADR-010: backend is the source of truth; mocks never power live operations.

## 2. Findings and tasks

| ID | Priority | Finding | Remediation | Depends on | Acceptance | Status |
|---|---|---|---|---|---|---|
| A-01 / C-01 | P0 | Live pages read mock data | Backend props/endpoints; remove live mock bootstrap | — | No live page imports `@/data` stores; mutations persist | Completed |
| A-02 / C-02 | P1 | Incomplete `TransactionEngine` | Deprecate/retire; prevent accidental use | — | No service injects or invokes it; architecture test | Completed |
| A-03 / C-13 | P1 | Contracts are comments | Add used contracts and bindings; remove fake | Inventory/ledger | Bindings tested | Completed |
| A-04 / C-03..C-07 | P1 | Inventory ownership crossed | Inventory intents; refactor Sale/Purchase/Product/Return | Contract design | Only Inventory writes stock/cost | Completed |
| A-05 / C-08 | P1 | Expense controller owns business logic | Extract to `ExpenseService`; thin controller | — | Service tests and controller tests pass | Completed |
| A-06 / C-09..C-10 | P2 | Reporting reads across domains | Stable query boundary; retire duplicate facade | Contracts | Reports still pass; no writes | Accepted deferral |
| A-07 | P1 | No capability registry | Registry, dependencies, company overrides, defaults | Company settings | Service tests and frontend props | Completed |
| A-08 / C-12 | P2 | Hardcoded navigation | Typed navigation registry | Capability props | Sidebar/mobile use registry | Completed |
| A-09 / C-14 | P2 | No server events | After-commit events for notifications/audit | Canonical services | Events after commit; no stock/cash in listeners | Completed |
| A-10 / C-11 | P2 | God models | Narrow command/query boundaries where demonstrated | Contracts | No inappropriate new cross-domain writes | Accepted deferral |
| A-11 | P2 | Weak architecture tests | Targeted architecture rules | All | Tests enforce boundaries | Completed |

## 3. Execution order

1. S0 live data integrity.
2. S1 canonical transaction integrity.
3. S2 inventory ownership.
4. S3 expense ownership.
5. S4 contracts.
6. S6 capability registry.
7. S7 frontend navigation.
8. S8 after-commit events.
9. S10 architecture tests.
10. Final verification.

## 4. Deferred decisions

- P2 god-model decomposition is deferred until there is a concrete extension consumer.
- Full reporting read-model extraction is deferred; report services remain read-only and tested.
- Warehouse tables, business type and operations remain out of scope.
