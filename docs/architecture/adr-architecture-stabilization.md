# Architecture Decision Records — Stabilization

**Baseline:** `405b960`  
**Status:** Accepted and implemented for stabilization; Warehouse remains out of scope.

## ADR-001 — Keep a modular monolith

**Decision:** Continue with a modular monolith; do not introduce microservices or distributed infrastructure.

**Reason:** Existing transactions depend on local database consistency. Splitting stock, sales and ledger across services would add failure modes without a demonstrated scaling requirement.

**Consequences:** Boundaries are enforced by code contracts and module registration, not network boundaries.

## ADR-002 — Canonical transaction services

**Decision:** `SaleService`, `PurchaseService` and `ReturnService` remain the canonical transactional paths. `TransactionEngine` is not the extension entry point until explicitly redesigned.

**Reason:** The engine is incomplete, calls a private inventory method, and bypasses ledger idempotency/party balances.

**Alternatives considered:**

- Complete the engine now — rejected; too much risk before domain boundaries are stable.
- Use the engine for Warehouse — rejected until inventory and ledger contracts exist.

## ADR-003 — Inventory is the sole stock writer

**Decision:** All stock and stock-cost writes go through Inventory application operations. Products, Purchasing, Sales and Returns request movements rather than mutating stock fields.

**Reason:** Multiple paths already exist, including the legacy `SaleReturnService` and direct product cost updates.

**Consequences:** Some services become orchestrators; inventory tests become mandatory for new workflows.

## ADR-004 — Internal capability registry, not a plugin marketplace

**Decision:** Add a small internal capability registry with dependencies, profile defaults and company overrides. Do not build a third-party plugin loader.

**Reason:** Optional modules need independent enablement, but a marketplace is premature and would introduce unnecessary security and lifecycle complexity.

**Consequences:** Module registration is explicit PHP code and typed frontend metadata.

## ADR-005 — Relational core, JSON for configuration only

**Decision:** Keep transactional data relational. Use JSON/metadata only for settings and extension descriptive data, with validation and versioning.

**Reason:** Stock, cash, sales and purchase facts require constraints, indexes and historical reconciliation.

**Consequences:** No EAV or metadata table for core quantities, prices or states.

## ADR-006 — Synchronous invariants, after-commit events

**Decision:** Stock, cash, balances, returns and commission correction remain in one synchronous database transaction. Domain events are only for notifications, audit fan-out and cache/report invalidation after commit.

**Reason:** Async listeners cannot be the sole record of a stock or cash movement.

**Consequences:** Event listeners must be idempotent and non-critical.

## ADR-007 — One typed frontend navigation registry

**Decision:** Derive sidebar, mobile More menu, dashboard cards, settings and reports from one typed registry keyed by capability/permission.

**Reason:** Current hardcoded navigation in multiple layouts creates dead links and repeated edits.

**Consequences:** Disabled capabilities remove entries centrally; route components stay explicit.

## ADR-008 — Warehouse as an optional extension

**Decision:** Warehouse will be an optional module that reuses shared domains and owns only transfer/production/location tables. It will not add mandatory columns to core entities.

**Reason:** Prevents core from depending on Warehouse and preserves multi-business support.

**Consequences:** Warehouse implementation waits for capability registry, inventory ownership and notification/event boundaries.

## ADR-012 — Business types select capability profiles

**Decision:** Add a validated `companies.business_type` string (`retail`, `warehouse`) and resolve its default capabilities from `config/business_types.php` and `config/capabilities.php`. Company overrides remain authoritative and are never erased by a profile change. Business type is not a permission and does not create controller-level branching.

**Reason:** Warehouse needs a reusable business identity without a parallel feature-flag system or duplicate shared modules.

**Consequences:** Existing companies default to Retail; new business types are configuration additions; controlled type changes are blocked after operational history.
