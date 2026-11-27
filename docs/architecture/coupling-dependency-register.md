# Coupling and Dependency Register

**Baseline:** `405b960`  
**Purpose:** Record concrete cross-domain dependencies and the recommended boundary.  
**Implementation status:** C-01 through C-08 and C-12 through C-14 remediated; C-09/C-10 accepted reporting read-model deferral; C-11 accepted god-model deferral. See `stabilization-final-verification.md`.

## 1. Dependency severity table

| ID | Coupling | Evidence | Risk | Recommended boundary |
|---|---|---|---|---|
| C-01 | Live frontend → mock stores | `application/bootstrap.ts`, `TransactionContext.tsx`, `ExpenseDetail`, `ExpenseCategories`, `SalesTrendChart`, `PartyReport`, return details | P0: fabricated figures and local-only mutations | Backend props/endpoints only; mock stores dev-only |
| C-02 | `TransactionEngine` → private `InventoryService::applyMovement` | `TransactionEngine.php`; `InventoryService::applyMovement` is private | P1: fatal if the unused engine is enabled; bypasses ledger idempotency | Retire the engine or expose formal inventory intents; do not use direct private calls |
| C-03 | Sales → Inventory + Product + Ledger + Authorization | `SaleService` | P1: sales owns stock/cost/ledger details | Sales calls inventory/ledger public services; inventory owns stock fields |
| C-04 | Purchasing → Inventory + Product cost fields + Ledger | `PurchaseService` | P1: purchase writes product costs and stock mirror | Inventory/receiving service owns stock/cost update; purchasing owns bill lifecycle |
| C-05 | Returns → Inventory + Ledger + Commission + Sale/Purchase documents | `ReturnService` | P1: orchestration is correct but broad | Keep return orchestration; use explicit inventory/ledger/commission contracts |
| C-06 | Product → InventoryTransaction + CompanyStockService | `ProductService` opening stock path | P1: products write inventory history | Inventory service owns opening-stock movement; product asks for it |
| C-07 | Legacy `SaleReturnService` → direct inventory tables + product stock | `SaleReturnService.php` | P1: bypasses canonical ReturnService/InventoryService | Remove/retire in favor of ReturnService |
| C-08 | Expense controller → Ledger + Expense model | `ExpenseController.php`; `ExpenseService` is empty | P1: finance logic outside domain | Move to ExpenseService |
| C-09 | Reports → operational tables directly | `InventoryReportService`, `SalesReportService`, `FinancialReportService`, etc. | P2: schema coupling; no stable read contract | Keep read models but expose report query interfaces/views |
| C-10 | `ReportService` legacy facade → duplicate queries | `ReportService.php` | P2: two reporting entry points | Migrate callers to domain report services |
| C-11 | Company model → all operational relations | `app/Models/Company.php` | P2: company becomes integration hub | Keep identity relations; move operational queries to domains |
| C-12 | Frontend layouts → hardcoded navigation | Sidebar, BottomNav, Header, `data/dashboard.ts` | P2: every module edits multiple files | Navigation registry |
| C-13 | `ServiceContracts.php` → no implementations | `app/Domains/Contracts`; architecture test | P1: false decoupling | Add only used contracts and bindings |
| C-14 | No events/listeners/jobs | repository-wide | P2: no after-commit notification path | Domain events after commit for notifications only |

## 2. Detailed examples

### 2.1 Sales

`SaleService` is the canonical sale path. It resolves customer/salesman, calculates discounts, writes sale and sale items, calls `InventoryService::recordSale`, writes party balances through `PartyBalance`, and posts cash/invoice rows through `CashLedgerService`.

This is a sensible **application orchestration** service, but it reaches through `Product` for stock fields and through the ledger model. The inventory write should be expressed as an intent (`issue stock`) and the ledger write through a ledger contract.

### 2.2 Purchasing

`PurchaseService` validates supplier and product, creates the bill and items, updates `Product` cost fields, hydrates company stock, calls `InventoryService::recordPurchase`, then writes party/cash rows.

The main ownership violation is direct product cost/stock mutation. That logic belongs to a receiving/costing operation in Inventory or a dedicated Purchasing cost service that delegates the stock portion.

### 2.3 Returns

`ReturnService` is a long orchestration service. It handles validation, stock return, party credit, refund cash, original document tracking and commission correction. The orchestration belongs at the application boundary; individual effects should be public inventory/ledger/commission operations.

### 2.4 Frontend mocks

The global application bootstrap creates mock stores even though the pages are server-backed. This is not a harmless prototype leftover: Expense deletion mutates only the mock store, and dashboard trend numbers come from generated demo data.

## 3. Dependency direction recommendation

```text
Core platform
  Authorization, Company, Organization, Settings, Audit, Backup
        ↑
Shared domains
  Contacts, Products, Inventory, Sales, Purchasing, Returns,
  Payments, Ledger, Expenses, Commission, Reports
        ↑
Optional extensions
  Warehouse, Manufacturing, E-commerce, Fashion
```

Rules:

- Core must not depend on extensions.
- Shared domains must not depend on optional extensions.
- Extensions may depend on shared public contracts.
- Cross-domain reads may use read models; cross-domain writes must use an application service or an explicit intent contract.
- No extension writes another domain's tables directly.
- No optional module is required by the core bootstrap.

## 4. High-priority resolution order

1. Remove mock data from live UI (C-01).
2. Retire or isolate the incomplete transaction engine (C-02).
3. Make inventory the sole stock/cost writer (C-03 through C-07).
4. Move expense behavior into its domain (C-08).
5. Define the small public contracts actually used by extensions (C-13).
6. Add capability/navigation registration (C-12).
7. Add after-commit notification events (C-14).
