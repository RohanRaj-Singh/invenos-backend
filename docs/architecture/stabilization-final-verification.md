# Stabilization Final Verification

**Branch:** `variation/clothing-erp`  
**HEAD:** `405b960` (no commit created)  
**Date:** 2026-11-27

## 1. Source documents reviewed

1. `architecture-overview.md`
2. `architecture-audit-2026-11.md`
3. `coupling-dependency-register.md`
4. `extensibility-architecture-proposal.md`
5. `database-extensibility-assessment.md`
6. `remediation-roadmap.md`
7. `warehouse-readiness-assessment.md`
8. `adr-architecture-stabilization.md`

The consolidation is in `stabilization-master-plan.md`; progress in `stabilization-progress.md`; dependency rules in `stabilization-dependency-map.md`.

## 2. Implemented remediations

### Live data integrity

- Expense list/detail/categories now use backend data and backend mutations.
- Expense CRUD and category CRUD routes/controllers/services added.
- Dashboard trend uses backend `salesTrend()` data.
- Party report uses the backend party-ledger report.
- Return detail pages use the canonical `Return` prop; return creation posts to the canonical workflow.
- POS customer selector uses backend customers.
- Mock transaction application context is no longer wrapped around the live app shell; it throws outside development.
- Live pages no longer import `@/data` mock stores (enforced by architecture test).

### Canonical transactions and inventory ownership

- `TransactionEngine` is deprecated; `process()` throws and no live domain imports it.
- `InventoryOperations` and `LedgerOperations` are real contract interfaces with container bindings.
- Inventory owns opening stock, purchase cost, sale uncosted consumption, status recalculation, return movements and archived-product movements.
- `ProductService`, `PurchaseService`, `SaleService`, `ReturnService`, `SaleReturnService` and `PurchaseReturnService` delegate stock writes to Inventory.
- `SaleReturnController` list/show use the canonical `ReturnService`.

### Expense ownership

- `ExpenseService` owns create/update/delete, category operations and cash-ledger posting/reversal.
- `ExpenseController` is a thin HTTP layer.
- Expense update reverses the previous cash row and posts a replacement.
- Expense delete reverses active cash rows.
- Category uniqueness is organization-scoped.

### Capability architecture

- `config/capabilities.php`: standard business profile, capability definitions and dependencies.
- `CompanyCapabilityService`: defaults, company overrides, dependency validation and effective capability resolution.
- `company_capabilities` additive migration.
- `company.capability` route middleware gates operational groups.
- Inertia shares `companyCapabilities`.
- Enabling a capability never grants a permission.

### Frontend modularity

- `features/navigation/registry.ts` is the single navigation source.
- Sidebar and mobile navigation derive from the registry.
- Capability and permission checks are applied centrally.
- Disabled capabilities remove entries and their routes return 404.

### Events

- Sale, Purchase, Return, Payment and Expense events are scheduled with `DB::afterCommit`.
- No stock or cash change depends on an asynchronous listener.

### Architecture tests

- Contract bindings.
- Inventory-only stock writes.
- Retired engine not used by live domains.
- Fake `ServiceContracts.php` removed.
- Live pages do not import mock stores.
- Navigation is registry-driven.

## 3. Verification results

| Check | Result |
|---|---|
| Full backend suite | **586 passed, 8 failed** |
| Failure classification | All 8 match pre-existing baseline failures; no new stabilization regression |
| Targeted inventory/products/sales/purchases/returns | 103 passed, 1 pre-existing failure |
| Final targeted inventory/products/architecture/capability/expense | 86 passed |
| Capability/expense/architecture tests | 12 passed |
| TypeScript (`tsc --noEmit`) | Passed |
| Production build (`npm run build`) | Passed |
| Capability migration | Applied successfully |
| `git diff --check` | No whitespace errors |

Pre-existing failures:

- Branding tests (2)
- Dashboard report shape
- Database sale cascade expectation
- Example route auth redirect
- Profile account deletion
- Report inventory shape
- Sales insufficient-stock expectation

## 4. Remaining accepted debt

- **P2 reporting read models:** reports still read operational tables directly. Accepted because they are read-only and do not create write coupling or Warehouse blockers.
- **P2 god-model relations:** `Company` still exposes broad relationships. Accepted until a concrete extension consumer needs narrower query contracts.
- **P3 capability administration UI:** the registry and server enforcement are implemented; a dedicated admin UI was not requested.
- **P3 JSON schema versioning:** configuration remains JSON-backed with existing validation; no transactional data was moved into JSON.

## 5. Warehouse readiness

- Core and shared domains do not depend on Warehouse.
- Inventory is the sole stock writer.
- Capabilities can be enabled/disabled with dependencies.
- Frontend navigation is capability-aware.
- Historical data is retained when routes are unavailable.
- The canonical transaction path is clear.

**Verdict: READY WITH DOCUMENTED LIMITATIONS.** Warehouse work may begin after the P2 reporting/god-model review is scheduled; no P0/P1 stabilization blocker remains.
