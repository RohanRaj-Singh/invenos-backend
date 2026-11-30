# Warehouse W0 — Current State Audit

**Audit date:** 2026-11-27  
**Mode:** W0 was read-only. W1 foundation implementation followed W0 approval.  
**Actual branch/HEAD at W0:** `variation/clothing-erp` at `2f276ab`  
**Working tree at W0 start:** clean  
**Important baseline discrepancy:** the W0 brief and stabilization docs name `405b960`; the actual repository contains the stabilization commit `2f276ab` on top of it. The current code is authoritative.

## W1 implementation status

The following W1 foundation changes now exist:

- `companies.business_type` (`retail` default, `warehouse` supported).
- `config/business_types.php` registry.
- Retail and Warehouse capability profiles.
- Warehouse capability definitions and permissions.
- Profile-aware `CompanyCapabilityService`.
- Business-type selection in Workspace company creation/edit.
- Business-type visibility in company settings.
- Controlled business-type changes after operational history.
- Focused W1 tests.

W2 operational workflows are not implemented.

## 1. What was verified

| Area | Verified implementation | Warehouse implication |
|---|---|---|
| Organizations | Organizations have many companies; company code is unique per organization | Warehouse can be a Company under the existing organization |
| Company selection | Active company is session-based; user requires active organization + active company membership | Warehouse uses the existing switcher; no second hierarchy |
| Company membership | `company_user` has role, status, lifecycle and permission overrides | Warehouse users use existing membership and roles |
| Organization membership | `organization_user` has Owner/Admin/Member and lifecycle status | Existing administrative parent is sufficient |
| Business type | **Does not exist** on `companies` | W1 must add it |
| Capability registry | `company_capabilities`, config definitions, dependencies, middleware, Inertia exposure | Extend for a Warehouse profile; do not add a second flag system |
| Inventory writes | `InventoryOperations` bound to `InventoryService`; stock writes confined to Inventory | Warehouse must call new inventory intents, never write stock tables |
| Inventory transfers | **No transfer operation/table** | W4 must add an explicit inventory transfer boundary |
| Inventory production | **No production operation/table** | W3 must add an explicit production receipt boundary |
| Purchases | `PurchaseService` creates bill and receives stock immediately | Warehouse receiving needs a deliberate state model; see risks |
| Additional purchase costs | **No additional-cost fields or allocation** | W2 must add explicit receiving-cost support |
| Sales | `SaleService`; source enum is `pos/clinic/manual`; selling-unit prices | Wholesale can reuse sales, but needs a wholesale price/channel decision |
| Wholesale pricing | **No wholesale price/list** | W4 needs a minimal pricing mechanism |
| Returns | `ReturnService` canonical; lifecycle and reversals | Reuse |
| Ledger | `CashLedgerService`; idempotent `event_key`; company-scoped | Reuse; transfers should not post cash by default |
| Events | Sale/Purchase/Return/Payment/Expense dispatch after commit | Reuse for transfer notifications; listeners must be idempotent |
| Frontend | Typed navigation registry, permission/capability filtering, generic company dashboard | Add warehouse entries and dashboard widgets centrally |
| Product ownership | Company-owned products; organization catalog templates; SKU unique per company | Cross-company transfer requires product identity mapping |

## 2. Tenancy findings

- One organization can have multiple companies (`organizations.companies()`).
- A user can access multiple companies, but both the organization membership and company membership must be active.
- `ResolveCompanyContext` scopes accessible companies to the active organization when one is selected.
- `CompanySwitchController` sets both `active_company_id` and `active_organization_id`.
- `OrganizationSwitchController` clears an active company from another organization.
- Operational records use `BelongsToCompany`; catalog records use `BelongsToOrganization`.
- `CompanyScope` is fail-open in console/unit tests and for explicitly global routes; operational HTTP routes are protected by `company.required`.
- Company creation currently has no business type or capability-profile input.

## 3. Capability findings

Implemented:

- `config/capabilities.php` has one `standard` profile and core definitions.
- `CompanyCapabilityService` supports definitions, company overrides, dependency checks and effective capability lists.
- `company.capability` middleware returns 404 when disabled.
- Inertia shares `companyCapabilities`.
- Navigation is filtered by capability and permission.

Gaps:

- `Company` has no `business_type` or profile column.
- `profileDefaults()` always uses the global default profile; it does not derive from the company.
- There is no capability administration UI/API.
- There is no platform-level capability disable switch; company overrides are the only state.
- Existing companies have no `company_capabilities` rows but receive standard defaults by absence.
- No Warehouse profile or capability exists yet.

## 4. Inventory and transaction findings

`InventoryOperations` currently exposes:

- `recordOpeningStock`
- `recordPurchase`
- `recordSale`
- `recordReturn`
- `recordAdjustment`

There is **no** `transferOut`, `transferIn`, `productionIn`, or in-transit operation. `applyMovement()` is private and always uses the active company context.

The authoritative stock table is `company_product_stock` (`company_id`, `product_id`, quantity, uncosted quantity, average/last cost, status). `products.stock_quantity` is a compatibility mirror synchronized from Product writes. `inventory_transactions` is company-scoped and has types `purchase`, `sale`, `return`, `sale-return`, `purchase-return`, `adjustment`, `damage`, `consumption`.

`PurchaseService` immediately records stock for every purchase line, even when the purchase status is `pending`; there is no receiving state machine. This is a Warehouse risk and must be addressed before using PurchaseService for staged receiving.

## 5. Frontend findings

- `resources/js/features/navigation/registry.ts` is the navigation source.
- `Sidebar` and `BottomNav` consume it.
- `WorkspaceLayout` is the organization/company launcher shell.
- `Dashboard` is a generic company dashboard; quick actions are permission-filtered but not capability-filtered.
- Existing reusable UI patterns: page cards, tables, dialogs, bill forms, report layouts, mobile cards, print layouts.
- There are no Warehouse pages/routes.
- The frontend has no separate application; Warehouse should live under the same company ERP shell.

## 6. Verification conclusion

The stabilization claims are substantially accurate for the current HEAD, with one important stale-document issue: `architecture-overview.md` still describes pre-stabilization mocks/hardcoded navigation. The final verification and code reflect the stabilized state.

Warehouse can be modeled as a **Company with a Warehouse business type** under the existing Organization. The missing foundations are business type/profile selection, transfer/production inventory intents, staged receiving, additional cost allocation, wholesale pricing, and extension permissions.
