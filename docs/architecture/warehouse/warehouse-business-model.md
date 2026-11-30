# Warehouse Business Model

**Status:** W1 capability foundation implemented. Operational Warehouse workflows remain out of scope.

Implemented in W1:

- `companies.business_type` with `retail` and `warehouse`.
- `config/business_types.php` registry.
- Retail/Warehouse capability profiles.
- Warehouse capability definitions.
- Workspace business-type selection and visibility.
- Controlled business-type changes after operational history.

## 1. Definition

A Warehouse is an **independent operational Company** inside the existing Organization. It is not a stock location, branch, or WMS inside a retail company.

```text
Organization
  ├── Company (Retail / Standard)
  ├── Company (Warehouse)   ← independent stock, contacts, sales, purchases, users
  └── Company (Future vertical)
```

The Warehouse has its own:

- inventory and stock valuation
- suppliers and customers
- purchases, sales, payments, expenses, returns
- financial ledger
- users, roles, permissions and settings
- reports and dashboard

It reuses shared domain services and does not duplicate Sales, Purchasing, Inventory, Ledger or Returns.

## 2. Concepts must remain separate

| Concept | Responsibility | Current mechanism |
|---|---|---|
| Organization | Administrative parent and shared catalog | `organizations`, `organization_user` |
| Company | Independent business unit | `companies`, `company_user` |
| Business type | Nature of the business and default profile | **Missing**; W1 adds it |
| Capability | Enables a business function | `config/capabilities.php`, `company_capabilities` |
| Role | Organizational/company role | OrganizationRole, CompanyRole |
| Permission | Specific authorized action | `PermissionCatalog`, role maps, overrides |
| Inventory | Stock and valuation ownership | `InventoryService`, `company_product_stock`, `inventory_transactions` |
| Warehouse extension | Transfers, production entries, Warehouse reports | New extension tables/services |

Business type must not become a set of `if ($company->type === 'warehouse')` branches across controllers and services. It is a **default capability profile** plus a module availability decision.

## 3. Recommended Company business type

Add a `business_type` string to `companies` (additive migration in W1):

```text
business_type:
  retail       (existing default / standard profile)
  warehouse    (warehouse profile)
```

Why a string rather than an enum:

- Future verticals can be added without a schema rewrite.
- Validation belongs in a small registry, not a database enum.
- Existing companies default to `retail` and keep the current behavior.

Recommended config:

```php
'profiles' => [
    'retail' => [ /* current standard defaults */ ],
    'warehouse' => [
        'contacts.core',
        'products.core',
        'inventory.core',
        'purchasing.core',
        'sales.core',
        'payments.core',
        'expenses.core',
        'returns.core',
        'reports.core',
        'warehouse.core',
        'warehouse.production',
        'warehouse.transfers',
        'warehouse.wholesale',
    ],
],
```

`CompanyCapabilityService` should read `company.business_type` (or an explicit capability profile field) instead of always using the global default. Existing capability overrides remain authoritative.

### Business type change policy

Do not allow casual changes after operational data exists:

- Retail → Warehouse or Warehouse → Retail can invalidate navigation and workflows.
- Recommended: allow type change only while the company has no operational documents, or require a platform/admin migration operation.
- Existing capability overrides must not silently reappear or disappear.

This is an open decision in `warehouse-open-decisions.md`.

## 4. Capability proposal

Minimum useful capability set:

| Capability | Purpose | Dependencies |
|---|---|---|
| `warehouse.core` | Warehouse dashboard/operations availability | inventory, purchasing, sales, contacts, reports |
| `warehouse.production` | Lightweight finished-stock production | products, inventory |
| `warehouse.transfers` | Inter-business stock transfers | inventory, contacts, reports |
| `warehouse.wholesale` | Wholesale sales behavior/pricing | sales, inventory |

Do not create capabilities for every screen. Purchasing, payments, expenses and returns remain their existing capabilities.

Capability does not grant permission. A user with `warehouse.transfers` capability still needs `warehouse.transfers.receive` or `.dispatch`.

## 5. Roles and permissions

Existing company roles are **Admin** and **Salesman** (legacy Manager/Cashier aliases collapse onto them). W1 should reuse them rather than introduce a parallel role system:

- Warehouse Admin: existing company admin + warehouse permissions.
- Warehouse Operator/Salesman: existing salesman profile + explicit overrides for receiving, production or dispatch.

Recommended new permissions, namespaced to the extension:

```text
warehouse.view
warehouse.production.view
warehouse.production.create
warehouse.production.reverse
warehouse.transfers.view
warehouse.transfers.create
warehouse.transfers.dispatch
warehouse.transfers.receive
warehouse.transfers.cancel
warehouse.transfers.reverse
warehouse.reports.view
```

Wholesale sales should reuse `sales.view`, `sales.create`, `sales.view_all` and the `warehouse.wholesale` capability rather than a second sales permission set.

A dedicated `warehouse_operator` role is **not recommended for W1**. It would expand the role matrix and migration surface. Use existing roles plus permission overrides. If a later operational requirement proves role separation is needed, add it with a dedicated migration and permission map.

## 6. Ownership boundary

Warehouse extension owns:

- production entries and their cost components
- transfer headers, lines, receipts and discrepancies
- Warehouse-specific reports/read models
- Warehouse-specific settings in the existing company settings structure

Shared domains own:

- Products, stock, inventory movements, valuation
- Purchases, sales, returns, payments, expenses
- Contacts, ledger, commission, reports infrastructure

No Warehouse code may write `products.stock_quantity`, `company_product_stock`, `inventory_transactions`, `sales`, `purchase_bills` or `financial_transactions` directly.

## 7. Multi-company access

- A user may belong to both a Retail company and a Warehouse company in the same organization.
- The active company remains the security/operational boundary.
- The Warehouse dashboard must not aggregate another company’s stock or documents.
- A transfer is the only cross-company operation, and it must be explicitly authorized on both source and destination.
- Company switching remains in the existing company header; organization administration remains in Workspace.
