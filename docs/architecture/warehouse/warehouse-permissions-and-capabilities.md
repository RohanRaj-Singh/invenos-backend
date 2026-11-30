# Warehouse Permissions and Capabilities

**Status:** W1 capability and permission foundation implemented. W3 added and enforced production view/create/reverse routes under `warehouse.production`.

Implemented in W1:

- `config/business_types.php` with `retail` and `warehouse`.
- `config/capabilities.php` retail and warehouse profiles.
- `warehouse.core`, `.production`, `.transfers`, `.wholesale` definitions.
- Warehouse permission names in `PermissionCatalog`.
- Profile-aware `CompanyCapabilityService`.
- Workspace business-type selection/visibility.
- Capability/permission independence tests.

**Platform availability limitation:** there is no platform-wide capability-disable switch. Capability availability is resolved from the business-type profile and company overrides, then dependency validation. This preserves the existing capability architecture; a global platform switch remains a later decision.

## 1. Existing model

- Capability = feature availability.
- Permission = authorized action.
- Role = company/organization profile.
- Company = operational tenant.
- Capability never grants permission.
- Existing company roles: Admin, Salesman; Manager/Cashier are legacy aliases collapsed onto them.
- Existing capability middleware: `company.capability:<key>` returns 404 when disabled.
- Existing permission middleware: `company.permission:<module>,<action>`.
- Inertia shares `companyCapabilities` and the legacy nested `permissions` map.
- Frontend navigation filters by capability and permission.

## 2. Recommended capabilities

| Capability | Default for Warehouse | Dependencies | Notes |
|---|---|---|---|
| `warehouse.core` | Yes | inventory, purchasing, sales, contacts, reports | Enables Warehouse operational shell |
| `warehouse.production` | Yes | products, inventory | Lightweight production only |
| `warehouse.transfers` | Yes | inventory, contacts, reports | Inter-business transfer workflow |
| `warehouse.wholesale` | Yes | sales, inventory | Wholesale prices/channel |

Existing capabilities remain unchanged:

```text
contacts.core
products.core
inventory.core
purchasing.core
sales.core
payments.core
expenses.core
returns.core
commission.core
reports.core
```

Do not add `warehouse.purchases`, `warehouse.sales`, `warehouse.payments` — those are already shared capabilities.

### Profile behavior

- Retail profile: current standard capabilities.
- Warehouse profile: standard capabilities + warehouse capabilities.
- Company overrides remain authoritative.
- Disabling a dependency makes dependents unavailable.
- Disabling a capability hides navigation and blocks its routes; it must not delete history.
- There is currently no platform-level “disable for all companies” switch. Do not add one in W1 unless a platform product decision requires it.

## 3. Recommended permissions

Add extension permissions to `PermissionCatalog`:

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

Reuse existing:

```text
inventory.view, inventory.adjust_stock
purchases.view/create/print/view_cost
sales.view/view_all/create/print_invoice
returns.view/manage
payments.view/create
expenses.view/create
reports.view/print/export/view_financial
contacts.view/create/edit
```

### Role mapping recommendation

- Warehouse Admin: all shared admin permissions + all warehouse permissions.
- Warehouse Operator/Salesman: shared operational read permissions + explicit overrides for receive/dispatch/production as required.
- Do not add a new role in W1. If a dedicated warehouse operator role becomes necessary, create it through `CompanyRole` plus `CompanyRolePermissionMap` with tests; do not invent a second authorization system.

## 4. Route enforcement matrix

| Route group | Capability | Permission |
|---|---|---|
| `/inventory/*` | `inventory.core` | existing inventory/product permissions |
| `/purchases/*` | `purchasing.core` | existing purchase permissions |
| `/sales/*` | `sales.core` | existing sales permissions |
| `/returns/*` | `returns.core` | existing returns permissions |
| `/payments/*` | `payments.core` | existing payment permissions |
| `/expenses/*` | `expenses.core` | existing expense permissions |
| `/reports/*` | `reports.core` | existing report permissions |
| `/warehouse/production/*` | `warehouse.production` | production view/create/reverse |
| `/warehouse/transfers/*` | `warehouse.transfers` | transfer view/create/dispatch/receive/cancel/reverse |
| `/warehouse/reports/*` | `reports.core` + `warehouse.reports.view` | warehouse report view |
| `/warehouse` dashboard | `warehouse.core` | warehouse.view |

The server is authoritative. Hiding a frontend link is not authorization.

## 5. Transfer authorization

A transfer has two companies. Both sides matter:

- View: active member of source or destination with transfer view permission.
- Create: active source member with `warehouse.transfers.create`.
- Dispatch: active source member with `.dispatch` and source stock access.
- Receive: active destination member with `.receive` and destination stock access.
- Cancel: source member with `.cancel` (and admin-level where stock already moved).
- Reverse: admin-level source/destination permission; compensating records only.

Do not rely solely on `BelongsToCompany`; use explicit source/destination guards.

## 6. Frontend navigation

Add Warehouse entries to `features/navigation/registry.ts`:

```text
Warehouse
  ├── Overview
  ├── Production
  ├── Transfers
  └── Reports
```

Each item carries:

- capability (`warehouse.core`, `.production`, `.transfers`)
- permission (`warehouse.view`, etc.)
- explicit route component, not a server-provided URL.

Mobile More menu should include Warehouse entries for authorized users. Workspace remains the organization/company launcher, not the Warehouse operations dashboard.

## 7. Capability administration

The current registry has no admin UI/API. W1 should add the smallest administrative path:

- Show business type on the company form.
- Show effective capabilities read-only.
- Allow company admins to toggle extension capabilities where dependencies permit.
- Do not add a platform marketplace or a second feature-flag system.

If the UI is deferred, capability overrides can still be tested at the service/route level; that is a documented operational limitation, not a security bypass.
