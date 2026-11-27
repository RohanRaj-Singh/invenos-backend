# Stabilization Dependency Map

**Baseline:** `405b960`  
**Purpose:** Show the boundaries after the stabilization programme.

## 1. Dependency direction

```text
Core platform
  Authentication / Users
  Organizations / Companies / Memberships
  Authorization / Permissions / Capabilities
  Settings / Audit / Backup / Branding
          ▲
          │
Shared business domains
  Contacts → Products → Inventory
  Inventory ← Sales, Purchasing, Returns
  Sales / Purchasing → Contacts, Ledger
  Returns → Inventory, Ledger, Commission
  Payments → Sales, Purchasing, Ledger
  Expenses → Ledger
  Reports → read models across shared domains
          ▲
          │
Optional extensions (future)
  Warehouse, Manufacturing, E-commerce, Fashion
```

## 2. Real public contracts

| Contract | Implementation | Consumers |
|---|---|---|
| `InventoryOperations` | `InventoryService` | Sales, Purchasing, Returns, Products |
| `LedgerOperations` | `CashLedgerService` | Sales, Purchasing, Returns, Payments, Expenses |

Contracts are intentionally limited to write boundaries that shared domains/extensions need. Reporting remains a read-model layer, not a write contract.

## 3. Inventory write ownership

- `InventoryService` is the only domain that updates stock quantities or stock-cost state.
- `ProductService` requests opening stock and status recalculation.
- `PurchaseService` supplies receipt cost values through `InventoryService::applyPurchaseCost`.
- `SaleService` consumes uncosted stock through `InventoryService::consumeUncosted`.
- `ReturnService`, `SaleReturnService`, and `PurchaseReturnService` request return movements.
- `Product` retains compatibility mirror fields; the mirror is synchronized from Inventory writes.

## 4. Capability dependencies

```text
contacts.core
  └── products.core
        └── inventory.core
              ├── purchasing.core ─┐
              ├── sales.core ──────┼── payments.core
              │                    └── returns.core
              └── commission.core (requires sales.core)
expenses.core
reports.core
```

A disabled capability hides its route group with a 404 and removes its frontend navigation. It does not delete history.

## 5. Retired path

`TransactionEngine` remains in the repository for historical reference but is marked `@deprecated` and `process()` throws. No live domain imports it. New work must use `SaleService`, `PurchaseService`, or `ReturnService`.

## 6. Frontend data ownership

- Live pages use Inertia props/endpoints.
- Mock stores are development-only (`bootstrapApplication()` throws in production) and are not wrapped around the live app shell.
- `Sidebar` and `BottomNav` derive from `resources/js/features/navigation/registry.ts`.
- Dashboard trends, party statements, return details and expense pages use backend data.
