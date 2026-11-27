# Architecture Audit — November 2026

**Baseline:** `variation/clothing-erp` at `405b960`  
**Mode:** Original read-only Stage A audit, preserved as evidence.  
**Implementation status:** Stabilization completed. See `stabilization-final-verification.md`; original findings remain historical evidence.

## 1. Executive assessment

The platform has a credible **modular monolith** foundation, but it is not yet ready for Warehouse or other optional verticals without a stabilization phase.

Strong points:

- Company and organization scoping is explicit and tested.
- Idempotent cash ledger and checkout paths exist.
- Commission, lifecycle and reporting have real domain services.
- Permissions are server-enforced.

Blocking architectural issues:

1. **Live frontend pages are using mock data and mock stores.**
2. **A second, incomplete transaction engine conflicts with the canonical Sales/Purchase/Return services.**
3. **The declared ServiceContracts are comments only.**
4. **Inventory, product, financial and reporting ownership is crossed through direct model/table access.**
5. **There is no capability/module registry, business profile, or feature lifecycle.**
6. **Frontend navigation and dashboard registration are hardcoded.**

## 2. Severity model

| Priority | Meaning |
|---|---|
| P0 | Critical data integrity or user-facing correctness risk |
| P1 | High-risk coupling, runtime path or extensibility blocker |
| P2 | Important maintainability and consistency issue |
| P3 | Future refinement |

## 3. Findings

### A-01 — P0 — Live pages read mock data

**Evidence**

- `resources/js/application/bootstrap.ts` constructs `MockInventoryStore`, `MockFinancialStore`, `MockTransactionStore`, `LiveStatsStore` and a local `EventBus`.
- `resources/js/features/transactions/TransactionContext.tsx` calls `bootstrapApplication()` in the live app.
- `resources/js/Pages/expenses/ExpenseDetail.tsx` reads `getExpenseByNumber()` from `@/data/expenses` and deletes through a mock store, despite `ExpenseController::show` passing a real `expense` prop.
- `resources/js/Pages/expenses/ExpenseCategories.tsx` reads and mutates `@/data/expense-categories` instead of the server categories.
- `resources/js/Pages/dashboard/components/SalesTrendChart.tsx` computes the dashboard trend from `allSales` and `purchaseBills` mock stores.
- `resources/js/Pages/reports/PartyReport.tsx` and the return detail pages use `@/data/reports-data` and `@/data/returns`.
- `resources/js/application/live-stats.ts` computes its dashboard values from mock products, sales, purchases and expenses.

**Impact**

Users can see fabricated figures and perform actions that only mutate client-side mock stores. This is a correctness and trust issue, not just technical debt.

**Recommendation**

Choose the backend as the only source of truth. Either remove mock stores from the live application bootstrap or isolate them behind an explicit development-only boundary. Replace live mock-backed pages with Inertia props or backend endpoints. This requires a product decision and targeted page-by-page migration; it should not be a broad rewrite.

---

### A-02 — P1 — Parallel transaction engine is incomplete and unsafe

**Evidence**

- `app/Domains/Transactions/Services/TransactionEngine.php` claims to be the universal path for Sale, Purchase, Return, Adjustment, Transfer and Manufacturing.
- `TransactionServiceProvider` registers only `SaleType` and `ReturnType`; no purchase type is registered.
- `app/Domains/Transactions/Types/PurchaseType.php` does not exist.
- `TransactionEngine::process()` calls `InventoryService::applyMovement()` directly. `applyMovement()` is `private` on `InventoryService`, so this path would fail if invoked.
- It creates `FinancialTransaction` rows directly without `CashLedgerService`, `event_key` idempotency or `PartyBalance` updates.
- No application code found using `TransactionEngine`; `SaleService`, `PurchaseService` and `ReturnService` are the live paths.

**Impact**

The codebase presents two competing transaction architectures. The unused path is a trap for the future Warehouse implementation: using it would bypass stock, ledger and balance guarantees.

**Recommendation**

Make `SaleService`/`PurchaseService`/`ReturnService` the canonical paths for now. Mark `TransactionEngine` deprecated and remove it or isolate it behind a documented extension adapter. Do not build Warehouse on it until the canonical contract and ledger behavior are agreed.

---

### A-03 — P1 — Service contracts are not implemented

**Evidence**

`app/Domains/Contracts/ServiceContracts.php` declares interfaces such as `InventoryServiceInterface`, `SaleServiceInterface`, `PurchaseServiceInterface`, `PaymentServiceInterface` and `ReportServiceInterface`, but all method bodies are comments. No domain service implements these interfaces. `ArchitectureTest` only asserts that the file exists.

**Impact**

The contracts create a false sense of decoupling. Cross-domain consumers continue to depend on concrete services and models.

**Recommendation**

Do not implement every interface. Add a small set of real contracts for boundaries that extensions will actually use: inventory movement, sales/purchase creation, ledger posting, and report querying. Bind them in service providers and test the bindings.

---

### A-04 — P1 — Inventory ownership is crossed

**Evidence**

- `SaleService` directly decrements `Product::$uncosted_qty`, reads/writes product stock through `InventoryService`, and calls `CashLedgerService`.
- `PurchaseService` directly updates `Product` cost fields (`last_purchase_cost`, `default_purchase_cost`, `average_cost`, `uncosted_qty`) and creates purchase items, then calls `InventoryService`.
- `ProductService` creates `InventoryTransaction` rows and calls `CompanyStockService` when opening stock is entered.
- `ReturnService` calls inventory movements but directly reads `SaleItem` and updates the original document's return fields.
- `SaleReturnService` is a separate legacy path that writes `InventoryTransaction` and increments `Product::stock_quantity` directly, bypassing `InventoryService` and `CompanyStockService`.

**Impact**

Inventory integrity depends on several domains remembering the same rules. A Warehouse extension could introduce a fourth path and break stock/cost consistency.

**Recommendation**

Make Inventory the sole owner of stock balance, stock movement and valuation. Expose explicit inventory intents (`receive`, `issue`, `return`, `adjust`, `transfer`) and forbid other domains from writing stock fields or inventory tables. Retire the legacy `SaleReturnService` path in favor of `ReturnService`.

---

### A-05 — P1 — Expense domain is a stub while controller owns behavior

**Evidence**

`app/Domains/Expenses/Services/ExpenseService.php` contains only a placeholder class. `ExpenseController` performs validation, creation, category checks, ledger posting and reversal logic directly.

**Impact**

Finance behavior is in HTTP controllers, cannot be reused by an extension or a queued operation, and is outside the domain boundary.

**Recommendation**

Move expense creation/update/delete and ledger posting into `ExpenseService`. Keep the controller thin. Add service-level tests before moving the HTTP tests.

---

### A-06 — P1 — Reports read across domains directly

**Evidence**

`InventoryReportService`, `FinancialReportService`, `SalesReportService`, `PurchaseReportService`, `DayBookReportService` and `ContactReportService` query `sale_items`, `sales`, `purchase_bills`, `return_items`, `inventory_transactions`, `financial_transactions` and stock tables directly. `ReportService` is a legacy facade with duplicate financial queries.

**Impact**

Read-only cross-domain access is often acceptable, but it is not a stable public boundary. Schema changes require coordinated report changes, and extension reports can silently diverge from domain rules.

**Recommendation**

Keep read models, but define report-owned query services or views for shared reporting semantics. Do not expose write access through report services. Retire the legacy facade when callers are migrated.

---

### A-07 — P1 — No capability/module registry

**Evidence**

- `Company` has no business type or module enablement concept.
- `PermissionCatalog` is a fixed list of permissions.
- `CompanyRolePermissionMap` has only Admin/Salesman profiles plus legacy Manager/Cashier aliases.
- `CompanyRole::assignable()` exposes only Admin and Salesman.
- Navigation and dashboard registration are hardcoded in frontend files.
- Optional Clinic was removed from runtime by deleting code, not by disabling a capability.

**Impact**

A company cannot independently enable “wholesale pricing”, “warehouse transfers” or “production entries”. Adding a vertical requires modifying core permission/navigation files and removing dead code later.

**Recommendation**

Introduce a small internal capability registry with names, dependencies, defaults and company overrides. Keep business type as a set of default capabilities, not a hard-coded branch in every service. Integrate capabilities with the existing permission system rather than creating a parallel one.

---

### A-08 — P2 — Frontend navigation is hardcoded

**Evidence**

Sidebar, BottomNav, Header, `resources/js/data/dashboard.ts`, and employee capability labels hardcode operational entries and permission checks. There is no shared route/navigation registry.

**Impact**

Every new module edits multiple layout files. A disabled capability can leave dead links or a missing imported route unless every file is updated.

**Recommendation**

Define one typed frontend navigation registry keyed by capability/permission, then derive desktop, mobile and dashboard entries from it. Keep route components explicit; do not use unvalidated dynamic imports.

---

### A-09 — P2 — No domain events or after-commit layer

**Evidence**

No `Events`, `Listeners`, `Jobs`, `Observers` or `Subscribers` directories exist. Domain effects are applied synchronously inside service transactions. A local frontend `EventBus` exists but is not a server event system.

**Impact**

Notifications, transfer receiving confirmations and asynchronous reporting cannot be added without deviating from the current style. Alternatively, adding queued listeners later could accidentally move critical stock/ledger work out of the transaction.

**Recommendation**

Keep stock and ledger changes synchronous inside the database transaction. Introduce domain events only for after-commit notifications and audit fan-out, with idempotent listeners. Do not use events to replace transaction guarantees.

---

### A-10 — P2 — God models and broad model access

**Evidence**

`Company` contains relationships for products, contacts, sales, purchases, expenses, returns, financial and inventory transactions. `Sale` and `Product` are used directly by several domains. `FinancialTransaction` is used directly by controllers and services outside Ledger.

**Impact**

Models become the de facto integration layer. Ownership is unclear and changes ripple broadly.

**Recommendation**

Keep Eloquent models internal to their domain where practical. Expose query/command services or narrow read contracts. Company may retain identity relations, but operational relationships should move to their owning domains.

---

### A-11 — P2 — Architecture tests are weak and currently failing

**Evidence**

`tests/Feature/Architecture/ArchitectureTest.php` checks required directories and only verifies that `ServiceContracts.php` exists. Its domain-directory test fails because `app/Domains/Inventory/DTOs` does not exist.

**Impact**

The test suite does not enforce domain boundaries, contract bindings, forbidden imports or module isolation. The one architecture test is partly a false signal.

**Recommendation**

Replace the directory checklist with targeted rules: no direct writes to another domain's tables from extension code, no shared domain depending on optional modules, and service-provider bindings for public contracts. Avoid blanket bans on legitimate read models.

---

## 4. What is not a finding

- Company/organization scoping and permission middleware were not found to be architecturally broken.
- Synchronous transactions for sales, purchases and returns are appropriate.
- Read-only report queries are not inherently wrong; the issue is the absence of stable query boundaries.
- JSON settings are appropriate for configuration; they are not replacing core transactional tables.
