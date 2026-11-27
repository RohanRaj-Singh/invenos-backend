# Invenos Architecture Overview

**Baseline:** `variation/clothing-erp` at `405b960` (clean working tree at audit start)  
**Status:** Actual implementation map, not a target design.

## 1. Shape of the system

```text
Laravel HTTP controllers / Inertia
        ↓
Domain application services (app/Domains/*)
        ↓
Eloquent models + shared models (app/Models)
        ↓
MySQL tables + JSON settings
        ↓
Inertia page props
        ↓
React pages in resources/js/Pages
        ↓
Shared layouts, feature components, local data/application stores
```

This is a **modular monolith with domain folders**, but the folders are not fully isolated. Services frequently consume another domain's Eloquent models and write another domain's tables directly.

## 2. Core platform

| Area | Location | Responsibility |
|---|---|---|
| Authentication and users | `app/Models/User`, Auth controllers, `app/Domains/Users` | Identity, login, password, platform admin flag |
| Organizations | `app/Domains/Organization`, `OrganizationContext` | Organization membership, roles, invitations, audit, settings |
| Companies | `app/Domains/Company`, `CompanyContext`, `CompanyResolver` | Company membership, active company, company roles, invitations |
| Authorization | `app/Domains/Authorization` | Permission catalog, role maps, effective company permissions, gates |
| Settings | `app/Domains/Settings` | Global and company settings, JSON-backed values |
| Lifecycle | `app/Services/Lifecycle`, `app/Policies/Lifecycle` | Archive, soft delete, restore, permanent delete and audit |
| Backup/branding | `app/Domains/Backup`, `app/Domains/Branding` | Backup/restore and business branding |
| Audit | `app/Models/AuditLog`, organization audit service | Audit records and utility views |

The core is not entirely business-free: `Company` exposes relationships to nearly every operational domain, and `CompanyContext` is consumed directly by inventory, products, sales, reports and commission code.

## 3. Shared business domains

| Domain | Main services | Owns | Notable direct consumers/dependencies |
|---|---|---|---|
| Products | `ProductService`, `ProductUnitService`, packaging/publish/clone services | Products, categories, product units, packaging, selling units, product templates | Inventory stock mirrors, organization catalog, POS, purchase/sale lines |
| Inventory | `InventoryService`, `CompanyStockService`, `CostResolver` | Inventory transactions, stock movement, company stock mirror, valuation primitives | Product, Company, Settings; called by Sales/Purchasing/Returns |
| Purchasing | `PurchaseService`, `PurchaseReturnService` | Purchase bills/items, supplier receiving, purchase cost | Inventory, Products, Contacts, Ledger, Lifecycle |
| Sales | `SaleService`, `CheckoutFingerprintService`, legacy `SaleReturnService` | Sales, sale items, checkout idempotency, salesman/cashier attribution | Inventory, Products, Contacts, Ledger, Authorization |
| Returns | `ReturnService` | Return documents/items, return effects, reversal, commission correction | Inventory, Ledger, Sale/Purchase, Commission |
| Payments | `PaymentService` | Customer/supplier payment recording and settlement | Sales, Purchasing, Ledger |
| Ledger | `CashLedgerService`, `PartyLedgerService`, `PartyBalance` | Cash events, party ledger derivation, idempotent cash rows | FinancialTransaction model |
| Expenses | `ExpenseService` (currently a stub) | Expense records and expense categories | Controller currently owns the implementation |
| Contacts | `ContactService` | Customers, suppliers and contact lifecycle | Sales, Purchasing, Ledger, Returns |
| Commission | `CommissionService`, `CommissionAccountingService` | Rules, calculations, accrual, settlement, commission reports | Sales, Ledger, Settings |
| Reports | Domain report services + `ReportService` facade | Read-only reporting and exports | Direct DB reads across Sales, Purchasing, Inventory, Ledger, Commission |

## 4. Actual domain dependency graph

The following edges were observed in imports/calls; dynamic `app(...)` calls add more hidden edges:

```text
Authorization ──► Company, Organization
Company ───────► Authorization, Organization
Inventory ─────► Company, Settings
Products ──────► Authorization, Company, Inventory
Purchasing ────► Company, Inventory, Products
Sales ─────────► Company, Inventory, Products, Authorization, Ledger
Returns ───────► Company, Inventory, Ledger, Commission
Commission ────► Ledger, Settings
Payments ──────► Ledger
Reports ───────► Authorization, Company, Inventory, Ledger, Commission
Transactions ──► Inventory (parallel, incomplete path)
```

This graph is not a contract graph. Most arrows point at concrete classes or Eloquent models.

## 5. Frontend architecture

- Inertia pages live under `resources/js/Pages`.
- Shared feature areas live under `resources/js/features` (`auth`, `billing`, `company`, `navigation`, `pos`, `printing`, `reporting`, `shared`, `transactions`).
- Navigation is hardcoded in `resources/js/layouts/Sidebar.tsx`, `BottomNav.tsx`, `Header.tsx` and `resources/js/data/dashboard.ts`.
- Permissions are passed from the server and read through `useAuth()` / `usePermission()`.
- A global client application context is bootstrapped in `resources/js/features/transactions/TransactionContext.tsx` through `resources/js/application/bootstrap.ts`.
- That bootstrap creates **mock inventory, financial and transaction stores**, a mock live-stats store and a local event bus.
- Several live pages also import mock stores directly (`ExpenseDetail`, `ExpenseCategories`, `SalesTrendChart`, `PartyReport`, return detail pages).

## 6. Infrastructure

- MySQL/MariaDB with 83 migrations at audit time.
- Synchronous database transactions are the primary integrity mechanism.
- No application `Events`, `Listeners`, `Jobs`, `Observers` or `Subscribers` directories were found.
- `CashLedgerService` provides idempotent cash rows through `event_key`.
- Settings are JSON-backed (`settings.values`, `company_settings.values`, `organizations.settings`, `company_user.permission_overrides`).
- Company stock is stored in `company_product_stock`; `products` retains compatibility stock fields.
- Soft deletes, lifecycle policies and company/organization global scopes are widely used.
- Frontend uses a local `EventBus` and mock stores in addition to server-backed Inertia pages.

## 7. What is already architecturally sound

- Company and organization scoping is explicit and tested in many operational paths.
- Cash events are idempotent and use compensating reversal rows.
- Commission is a separate domain with snapshots, accrual, settlement fields and financial reporting.
- Checkout idempotency is implemented and tested.
- Lifecycle operations centralize soft deletion, restoration and audit.
- Inertia pages generally consume server props for the main ERP lists and details.
- Permission enforcement is server-side; frontend checks are UX-only.
- Reports are separated into domain-specific report services, even when they use SQL read models.

## 8. Architectural caveats

The folder names imply more isolation than exists. The most important gaps are:

1. Live UI still reads mock data in several pages.
2. A parallel transaction engine exists but is incomplete and unsafe if enabled.
3. Service contracts are declarations only.
4. Inventory, product, ledger and report responsibilities cross domains through direct models/tables.
5. Optional module/capability registration does not exist; permissions are fixed catalog entries.
6. Frontend navigation and dashboard registration are hardcoded.
7. There is no event-driven after-commit notification layer.

See `architecture-audit-2026-11.md`, `coupling-dependency-register.md`, and `remediation-roadmap.md`.
