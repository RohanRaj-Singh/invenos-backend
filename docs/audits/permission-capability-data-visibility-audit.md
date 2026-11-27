# Invenos — Permission, Capability & Data Visibility Audit

**Status:** Audit and remediation plan only. No application, permission, database or UI code was changed.
**Branch / HEAD:** `variation/clothing-erp` / `bf53af1`
**Scope:** company roles, employee capability overrides, sensitive data delivery, backend authorization, tenant isolation, exports and secondary interfaces.
**Method:** read the actual authorization stack, route middleware, controllers, Eloquent models, Inertia props and React pages; traced sensitive fields from storage to browser. `php artisan route:list` was used to confirm route guards.

---

## 1. Executive answer

The reported cost-price exposure is **both a backend and a frontend problem**, not an isolated table defect:

1. `products.view_cost` exists in the permission catalog but is **never checked anywhere** in backend or frontend.
2. Inventory controllers pass full product models, including `last_purchase_cost`, `default_purchase_cost`, `opening_cost`, `average_cost`, `uncosted_qty`, to the browser for any user with `inventory.view` — a permission every salesman has by default.
3. `ProductTable`, `ProductCardView`, `ProductDetails` and the inventory header render cost/value/margin with **no permission condition**.
4. The same pattern repeats for:
   - company-wide financials on the dashboard (`dashboard.view` only);
   - customer/supplier balances (`contacts.view` only, `contacts.view_balance` unused);
   - sale item `cost_price` in sale detail/print props;
   - product sales/purchase history on the product page;
   - stock valuation in reports/exports (`reports.view_financial` unused).

No confirmed cross-company data leak was found. The failures are **within-company authorization and data-minimization failures**, plus one privilege-escalation path in employee capability management.

---

## 2. Actual authorization architecture

### 2.1 Flow

```text
Authenticated user
  → active organization (session + organization_user membership)
  → active company (session + company_user membership, status active)
  → CompanyRole profile (admin | salesman; manager/cashier are legacy aliases)
  → role canonical permission set (CompanyRolePermissionMap)
  → company_user.permission_overrides (true = grant, false = revoke, absent = inherit)
  → effective permissions (AuthorizationService::companyPermissions)
  → CompanyContext.canonicalPermissions + legacy nested props
  → route middleware (EnsureCompanyPermission → AuthorizationService)
  → controllers/services
  → Inertia props / JSON / exports / redirects
  → React `useAuth().can()` / `usePermission()` / `PermissionGuard`
```

### 2.2 Key components

| Component | File | Role |
| --- | --- | --- |
| Permission catalog | `app/Domains/Authorization/PermissionCatalog.php` | Names for platform, organization and company permissions |
| Company role map | `app/Domains/Authorization/CompanyRolePermissionMap.php` | Role defaults + override application + legacy nested map |
| Authorization service | `app/Domains/Authorization/AuthorizationService.php` | Effective company permissions, platform/organization checks, discount limit |
| Company context | `app/Domains/Company/CompanyContext.php` | Active company, role, canonical permissions, legacy `permissions()` props |
| Company resolver | `app/Domains/Company/Services/CompanyResolver.php` | Accessible companies, membership rows, role |
| Company scope | `app/Domains/Company/Services/CompanyScope.php` + `Models/Concerns/BelongsToCompany` | Global company filter on company-owned models |
| Company permission middleware | `app/Http/Middleware/EnsureCompanyPermission.php` | Route gate using `AuthorizationService::currentCompanyAllows` |
| Context resolver | `app/Http/Middleware/ResolveCompanyContext.php` | Resolves active company, sets effective permissions per request |
| Shared props | `app/Http/Middleware/HandleInertiaRequests.php` | `company`, `permissions`, `capabilities`, `companies`, organization props |
| Override UI | `app/Http/Controllers/EmployeeCapabilityController.php`, `resources/js/Pages/Company/EmployeeCapabilities.tsx` | Reads/writes `company_user.permission_overrides` |
| Frontend helpers | `resources/js/features/auth/AuthContext.tsx`, `PermissionGuard.tsx` | `can()`, `canModule()`, `usePermission()` |

### 2.3 Membership and tenancy

- `CompanyResolver::accessibleCompanies()` requires **active company membership AND active organization membership**.
- `AuthorizationService::companyPermissions()` returns `[]` when the company/organization is inactive, the organization membership is absent, the company membership is absent, or the membership is not active.
- `CompanyScope` filters company-owned models by active company and fails closed (returns no rows) outside the explicit workspace/platform/settings/utilities route allowlist.
- `CompanyContext` and `OrganizationContext` are registered as **scoped** services (`AppServiceProvider` line 24), not cross-request singletons.
- `ResolveCompanyContext` clears an inaccessible session company and recalculates effective permissions on every request.

---

## 3. Complete permission registry

### 3.1 Company permissions (43)

Every company permission is overrideable through `company_user.permission_overrides`. “Backend enforced” means the permission is checked by route middleware or an explicit service guard — not merely present in the catalog.

| Permission | Description | Admin default | Salesman default | Override | Backend enforced |
| --- | --- | --- | --- | --- | --- |
| `dashboard.view` | See company dashboard and metrics | Yes | Yes | Yes | Yes — dashboard + metrics routes |
| `products.view` | View product records | Yes | Yes | Yes | Yes — product detail/show routes |
| `products.create` | Create products | Yes | No | Yes | Yes — create/store routes |
| `products.edit` | Edit products | Yes | No | Yes | Yes — edit/update/archive/import routes |
| `products.delete` | Delete products | Yes | No | Yes | Yes — delete route/policy |
| `products.view_cost` | View product cost, stock value, margin | Yes | **No** | Yes | **No — never checked** |
| `inventory.view` | View inventory lists and stock pages | Yes | Yes | Yes | Yes — inventory route group |
| `inventory.adjust_stock` | Adjust stock | Yes | No | Yes | Yes — adjust route |
| `purchases.view` | View purchase bills | Yes | No | Yes | Yes — purchase route group |
| `purchases.create` | Create purchases | Yes | No | Yes | Yes — create/store routes |
| `purchases.delete` | Delete purchases | Yes | No | Yes | Yes — delete route |
| `purchases.print` | Print purchase bills | Yes | No | Yes | Yes — print route |
| `purchases.view_cost` | View purchase unit cost | Yes | No | Yes | **No — never checked** |
| `sales.view` | Access sales module | Yes | Yes | Yes | Yes — sales route group |
| `sales.view_own` | View own sales only | Yes | Yes | Yes | **Partial — implicit via absence of `view_all`; never explicitly checked** |
| `sales.view_all` | View all company sales | Yes | No | Yes | Yes — `SaleService::search/get`, salesman attribution |
| `sales.create` | Create sales/POS | Yes | Yes | Yes | Yes — sales store/POS routes |
| `sales.delete` | Delete sales | Yes | No | Yes | Yes — delete route + lifecycle gate |
| `sales.print_invoice` | Print invoices | Yes | Yes | Yes | Yes — print/PDF routes |
| `expenses.view` | View expenses | Yes | No | Yes | Yes — expense route group |
| `expenses.create` | Create expenses | Yes | No | Yes | Yes — create/store routes |
| `reports.view` | View reports | Yes | No | Yes | Yes — reports route group |
| `reports.print` | Print reports | Yes | No | Yes | Yes — print route |
| `reports.export` | Export reports | Yes | No | Yes | Yes — export routes |
| `reports.view_financial` | View financial reports | Yes | No | Yes | **No — never checked** |
| `returns.view` | View returns | Yes | No | Yes | Yes — returns routes |
| `returns.manage` | Process returns | Yes | No | Yes | Yes — returns routes |
| `payments.view` | View payments | Yes | No | Yes | Yes — payments route group |
| `payments.create` | Record payments | Yes | No | Yes | Yes — payment routes |
| `payments.delete` | Reverse payments | Yes | No | Yes | Yes — delete route |
| `contacts.view` | View contacts | Yes | Yes | Yes | Yes — contacts route group |
| `contacts.create` | Create contacts | Yes | No | Yes | Yes — create/store routes |
| `contacts.edit` | Edit contacts | Yes | No | Yes | Yes — update route |
| `contacts.delete` | Delete contacts | Yes | No | Yes | Yes — delete route |
| `contacts.view_balance` | View contact balances/ledger | Yes | No | Yes | **No — never checked** |
| `clinic.view` | View clinic | Yes | No | Yes | Yes — clinic route group |
| `clinic.manage` | Manage clinic records | Yes | No | Yes | Yes — clinic mutation routes |
| `settings.view` | View company settings | Yes | No | Yes | Yes — settings routes/categories |
| `settings.manage` | Change company settings | Yes | No | Yes | Yes — settings update route |
| `employees.manage` | Manage employees/capabilities | Yes | No | Yes | Yes — employee route group |
| `commissions.manage` | Configure/calculate/approve commissions | Yes | No | Yes | Yes — commission routes |
| `commissions.payout` | Mark commission paid | Yes | No | Yes | Yes — pay route |
| `commissions.view` | View own commission | Yes | Yes | Yes | Yes — mine route (own records) |

**Unused despite existing:** `products.view_cost`, `purchases.view_cost`, `reports.view_financial`, `contacts.view_balance`, and (effectively) `sales.view_own`.
**Missing but necessary:** financial dashboard visibility, sales cost/profit visibility, discount permission/limit policy.

### 3.2 Organization permissions (13)

| Permission | Owner | Admin | Member | Enforcement |
| --- | --- | --- | --- | --- |
| `organization.admin` | Yes | Yes | No | Organization middleware |
| `organization.view` | Yes | Yes | No | Route middleware |
| `organization.update` | Yes | Yes | No | Route middleware |
| `organization.members.view` | Yes | Yes | No | Route middleware |
| `organization.members.invite` | Yes | Yes | No | Route middleware |
| `organization.members.manage` | Yes | Yes | No | Route middleware |
| `organization.companies.view` | Yes | Yes | No | Route middleware |
| `organization.companies.create` | Yes | Yes | No | Route middleware |
| `organization.companies.update` | Yes | Yes | No | Route middleware |
| `organization.companies.members.manage` | Yes | Yes | No | Route middleware |
| `organization.catalog.manage` | Yes | Yes | No | Route middleware |
| `organization.audit.view` | Yes | Yes | No | Route middleware |
| `organization.ownership.transfer` | Yes | **No** | No | Route middleware |

### 3.3 Platform permissions (13)

All are granted to every platform administrator through `AuthorizationService::platformAllows`; there is no per-administrator platform role split.

`settings.access`, `utilities.access`, `platform.organizations.provision`, `lifecycle.delete-sales`, `lifecycle.restore-sales`, `lifecycle.delete-purchases`, `lifecycle.restore-purchases`, `lifecycle.delete-products`, `lifecycle.archive-products`, `lifecycle.archive-contacts`, `lifecycle.view-recycle-bin`, `lifecycle.restore-recycle-bin`, `lifecycle.permanent-delete`.

They are enforced by gates on platform/settings/utilities routes. Platform status does **not** bypass company permissions; a platform admin needs company membership and a company role for operational data.

---

## 4. Role–permission matrix (key capabilities)

| Capability | Super Admin | Company Admin / Manager | Salesman / Cashier |
| --- | --- | --- | --- |
| Platform administration | Yes (platform gates) | No | No |
| Company access | Only with active company + organization membership | Yes | Yes |
| View inventory | Company permissions required | Yes | Yes |
| View product cost / valuation | Not implied by platform role | Yes by default (`products.view_cost`) | **No by default, but currently exposed anyway** |
| View selling price | Company permissions required | Yes | Yes |
| Create/edit products | Not implied | Yes | No |
| Create sale / POS | Not implied | Yes | Yes |
| View all sales | Not implied | Yes (`sales.view_all`) | No |
| View own sales | Not implied | Yes | Yes |
| View expenses | Not implied | Yes | No |
| View company financial reports | Not implied | Yes | No by default |
| View dashboard financials | Not implied | Yes | **Yes today because no financial gate exists** |
| View customer balances | Not implied | Yes | **Yes today because `view_balance` is unused** |
| Manage employees | Not implied | Yes | No |
| Manage capabilities | Not implied | Yes | No |
| Configure commissions | Not implied | Yes | No |
| View own commission | Not implied | Yes | Yes (own records only) |
| Pay commissions | Not implied | Yes (`commissions.payout`) | No |
| Organization administration | No (separate role) | No | No |
| Organization Owner/Admin | No (separate membership) | No | No |

`Manager` is an alias for the Admin profile; `Cashier` is an alias for the Salesman profile (`CompanyRole::profile()`), so legacy rows inherit the matrix above.

---

## 5. Cost-price exposure — root cause

### 5.1 The permission is dead

- `PermissionCatalog::companyPermissions()` defines `products.view_cost` (`PermissionCatalog.php` line 61).
- `CompanyRolePermissionMap` omits it from the Salesman profile (`CompanyRolePermissionMap.php` lines 45–55).
- The capabilities screen labels it (`EmployeeCapabilities.tsx` line 41) and allows overriding it.
- **No backend or frontend code checks it.** Repository search finds it only in the catalog, role map, and capability labels.

### 5.2 Backend serializes cost fields unconditionally

1. `Product` has no `$hidden` and includes cost columns (`Product.php` lines 22–38). `ProductService::search()` selects `products.*` and eager-loads selling units (`ProductService.php` / `InventoryService::search()`).
2. `CompanyStockService::overlay/overlayMany` writes `average_cost` and `last_purchase_cost` onto every product model before serialization (`CompanyStockService.php`).
3. `InventoryController@index()` passes `$products->items()` directly to `inventory/ProductList` (`InventoryController.php` line 55).
4. `ProductController@show()` returns:
   - the full product (`toArray()`), including all cost columns;
   - all purchase items with `unit_cost` / `total_cost`;
   - all sale items, including `cost_price` (`ProductController.php` lines 134–167).
5. `SaleController@show()` and `printInvoice()` return `$sale->toArray()`; `SaleItem` exposes `cost_price` (`SaleItem.php` lines 10–20; `SaleController.php` lines 166–180).
6. `SaleController::posResponse()` passes `ProductService::search()` products — including cost fields — to the POS for every user with `sales.create` (`SaleController.php` ~line 100–125).
7. `DashboardController@index()` passes `financial`, `profit`, full stock summary, and low-stock product models (`DashboardController.php` lines 31–42).
8. `ProductExportController` writes `Purchase Cost` into CSV for `products.edit` users (`ProductExportController.php` lines 14–16, 74–77) without checking `view_cost`.

### 5.3 Frontend renders cost unconditionally

| Surface | Evidence |
| --- | --- |
| Inventory header stock value | `ProductList.tsx` lines 145–147 compute cost-based value; lines 189–192 display it |
| Desktop table “Purchase Price” and “Value” | `ProductTable.tsx` lines 44–49 (cost), 61–63 (headers), 153/192 (values) |
| Mobile card “Cost” | `ProductCardView.tsx` line 106 |
| Product detail stock value, cost price, margin | `ProductDetails.tsx` lines 94, 293–294, 308–309, 318–321 |
| Product detail purchase history unit cost | `ProductDetails.tsx` lines 368–369 |
| Dashboard financial KPIs | `Dashboard.tsx` lines 179–182, 193–206 |

There is **no `usePermission('products','viewCost')` anywhere**. The only permission-aware checks in inventory are edit/import (`ProductList.tsx` line 87), lifecycle/adjust actions (`ProductDetails.tsx` lines 77–80), and similar.

### 5.4 Result

A salesman with the default permission set can:

- read cost and cost-derived stock value from `/inventory` props and UI;
- read cost, margin, stock value, purchase unit costs and all purchase history from `/inventory/product/{id}`;
- read all sales history for that product, including customers and quantities;
- read raw cost fields from `/sales/pos` product props;
- read `cost_price` from own sale detail/print props;
- read company-wide purchases, expenses, inventory value, receivables, and a `profit` payload from `/` and `/api/dashboard/metrics`;
- read customer/supplier balances and transaction amounts from `/contacts` and `/contacts/{id}`;
- see non-functional dead permission toggles for cost/balance/financial access.

This is consistent with the reported behaviour.

---

## 6. Screen-by-screen data visibility assessment

| Screen / endpoint | Sensitive data delivered | Route permission | Backend field filter | Frontend check | Result |
| --- | --- | --- | --- | --- | --- |
| Dashboard `/` | Company sales, purchases, returns, expenses, inventory value, receivables, profit, recent sales, low-stock products with costs | `dashboard.view` | None | None for financials | **Exposure** |
| Dashboard API `/api/dashboard/metrics` | Today sales/purchases/expenses, receivables, low-stock count | `dashboard.view` | None | N/A | **Exposure** |
| Inventory `/inventory` | Full product models incl. all cost columns; cost-based header value | `inventory.view` | None | Only edit/import actions | **Exposure** |
| Inventory mobile cards | Cost | `inventory.view` | None | None | **Exposure** |
| Product detail `/inventory/product/{id}` | Product cost/average/opening, cost-based stock value, margin, purchase history with unit cost, all sales history with customer | `products.view` | None | Edit/adjust only | **Exposure** |
| Product edit/form | Cost defaults and margins | `products.edit` | None | N/A (admin) | Acceptable if `view_cost` intended for edit |
| POS `/sales/pos` | Product cost fields, purchase cost per selling unit | `sales.create` | None | None | **Exposure in props** |
| Sales list `/sales` | Own/all sales scoped correctly; no cost | `sales.view` | Server-scoped via `view_all` | N/A | Correct |
| Sale detail `/sales/{id}` | Sale and items incl. `cost_price`; customer outstanding | `sales.view` + own/all service check | None on item cost | No cost rendered | **Exposure in props** |
| Sale print `/sales/{id}/print` | Same sale array incl. cost_price | `sales.print_invoice` (salesman has) | None | None | **Exposure in props** |
| Sale receipt JSON `/sales/{id}/receipt` | Explicit receipt payload excludes cost_price | `sales.view` + own/all | Yes, hand-built whitelist | N/A | Correct |
| Purchases `/purchases`, detail, print | Purchase unit costs, totals, supplier balance in create props | `purchases.view` / `print` / `create` | None | No `view_cost`/`view_balance` check | **Exposure where access granted** |
| Contacts list `/contacts` | Phone, current balance, opening balance | `contacts.view` | None | None | **Exposure** |
| Contact detail `/contacts/{id}` | Balance, opening balance, full financial transactions | `contacts.view` | None | None | **Exposure** |
| Reports landing | All report cards incl. financial | `reports.view` | N/A | No `view_financial` filtering | Inconsistent |
| Stock report `/reports/stock` | Cost and cost-derived valuation | `reports.view` | None | No `view_financial`/`view_cost` check | **Exposure where access granted** |
| P&L, cash flow, balance sheet, financial overview | COGS, profit, cash, expenses | `reports.view` | None | No `view_financial` check | **Exposure where access granted** |
| Product CSV `/inventory/export.csv` | Purchase cost | `products.edit` | None | Export button gated on edit, not `view_cost` | **Exposure where edit granted** |
| Stock CSV/Excel exports | Cost-derived value | `reports.export` | None | No financial check | **Exposure where export granted** |
| Inventory movements/low-stock/valuation routes | Intended cost-bearing data, but pages are missing | `inventory.view` | None | N/A | **Broken route + latent exposure** |
| Commission history/detail | Manage-only; own mine route filtered by user | `commissions.manage` / `view` | Company + user scope | Tabs/links gated | Correct |
| Employee list/capabilities | Employee email/username, overrides, discount limit | `employees.manage` | Company membership scoped | Admin only | Correct scope, see self-escalation |
| Company settings | Operational settings, no cost | settings permissions | Controller guard | Category filtering | Correct |
| Platform pages | Global org/company/user/admin metadata; no product costs | platform gates | N/A | Platform nav | Correct |

---

## 7. Frontend/backend mismatches

| Feature | Frontend check | Backend check | Effective permission | Result |
| --- | --- | --- | --- | --- |
| Inventory cost/value | None | None (only `inventory.view`) | `products.view_cost` exists but unused | **Leak** |
| Product detail cost/margin/history | None for cost | None | unused | **Leak** |
| Dashboard financials | None | None (only `dashboard.view`) | no dedicated permission | **Leak** |
| Contact balances | None | None (only `contacts.view`) | `contacts.view_balance` unused | **Leak** |
| Dashboard quick action “Purchase/Payment/Expense/Return” | Only “Add Product” filtered (`Dashboard.tsx` lines 69–72) | Route permissions deny | salesman lacks create/manage | Buttons visible, then 403 |
| Sales list own/all | N/A | `sales.view_all` service check | correct | Correct |
| Product price override | `canOverridePrice = usePermission('products','edit')` in POS | `CompanyContext->can('products','edit')` | overrides ignored in backend | **Inconsistent** |
| Report export/print | `ReportToolbar` checks report print/export | Routes check same | correct | Correct |
| Report financial visibility | None | None | `view_financial` unused | **Mismatch** |
| Employee Capabilities | Full catalog toggles | `employees.manage` only | no self/ceiling guard | **Escalation risk** |

There are no hardcoded company-role checks in the operational UI apart from role labels and platform-admin lifecycle controls; the main failure is missing checks, not contradictory role strings.

---

## 8. Employee override integrity

### What works

- Overrides are stored per company in `company_user.permission_overrides`; they are company-scoped.
- `applyOverrides()` supports explicit grant (`true`), explicit deny (`false`) and inheritance (key absent) (`CompanyRolePermissionMap.php` lines 60–84).
- Effective permissions merge role profile + overrides via `AuthorizationService::companyPermissions()`.
- Grant/revoke is verified by `EmployeeCapabilityTest` (`sales.view_all` grant then revoke).
- Suspended/revoked/removed membership returns no company permissions; inaccessible companies are cleared from session.
- Permissions are recalculated every request; no cross-company permission cache exists.
- A user cannot change their own **role/status** (`CompanyEmployeeController` self guard).

### Defects

1. **Self-capability escalation (Critical, conditional).**
   `EmployeeCapabilityController@update` (lines 53–78) allows the acting user to be the target and accepts any company permission without a grant ceiling. A user holding `employees.manage` (by role or override) can grant themselves `settings.manage`, `commissions.payout`, `products.delete`, etc., and can edit peers. The route only requires `employees.manage`; there is no “cannot edit self” or “cannot grant what you do not hold” check. The UI exposes the Capabilities link for the current user too.

2. **Role changes preserve overrides.**
   `CompanyEmployeeController@update` (lines 147–156) changes only `role`, `status`, timestamps; it never clears/reconciles `permission_overrides` or `max_discount_pct`. Demoting a user can retain explicit grants; promoting can retain explicit denials. No audit/test covers this.

3. **Backend price-override check ignores overrides.**
   `SaleService.php` line 257 calls `CompanyContext::can('products','edit')`; `CompanyContext::can()` (lines 106–109) checks only the role profile. Therefore:
   - an Admin with `products.edit` explicitly denied can still override prices;
   - a Salesman explicitly granted `products.edit` is still denied.
   This contradicts `AuthorizationService::companyAllows`, which is used by route middleware.

4. **Empty effective set falls back to role defaults in shared props.**
   `CompanyContext::permissions()` (lines 96–104) returns the legacy role map when `canonicalPermissions` is empty. If every company capability is explicitly denied, the Inertia `permissions` prop still advertises the role defaults while the server middleware denies access. This is a fail-open presentation bug (and could expose navigation/controls on pages reachable through another permission).

5. **Discount limit can be self-set.**
   The same self-capability endpoint also writes `max_discount_pct`. A delegated capability manager can raise their own discount ceiling; `null` means unlimited.

---

## 9. Backend endpoints exposing sensitive information

| Endpoint | Data exposed | Guard today | Required control |
| --- | --- | --- | --- |
| `GET /` | Company financials, profit payload, stock summary, low-stock product costs | `dashboard.view` | Financial payload gated by a financial permission; cost fields gated by `view_cost` |
| `GET /api/dashboard/metrics` | Company sales/purchases/expenses/receivables | `dashboard.view` | Split own-sales vs company financial metrics |
| `GET /inventory` | Product cost columns, stock value | `inventory.view` | Strip cost fields unless `products.view_cost` |
| `GET /inventory/product/{id}` | Product costs, margin, stock value, purchase cost/history, all sales history | `products.view` | Strip cost/purchase fields and scope sales history |
| `GET /inventory/export.csv` | Purchase cost | `products.edit` | Require `view_cost` or omit column |
| `GET /inventory/import-template.csv` | Template includes purchase cost field | `products.edit` | Acceptable only for authorized import; verify view_cost |
| `GET /sales/pos` | Product costs in props | `sales.create` | Strip cost fields unless `view_cost` (POS does not display them) |
| `GET /sales/{id}`, `/sales/{id}/print` | Sale item `cost_price` | `sales.view` + own/all; `sales.print_invoice` | Strip `cost_price` unless `view_cost` |
| `GET /sales/{id}/receipt` | Safe receipt payload (no cost) | `sales.view` | Keep whitelist pattern |
| `GET /purchases/{id}`, `/purchases/{id}/print` | Purchase unit costs | `purchases.view` / `print` | Require `purchases.view_cost` |
| `GET /purchases/new` | Supplier current/opening balance | `purchases.create` | Require `contacts.view_balance` or strip balances |
| `GET /contacts`, `/contacts/{id}` | Balances, opening balance, transaction ledger | `contacts.view` | Require `contacts.view_balance`; decide phone visibility |
| `GET /reports/stock`, `/reports/stock/print` | Cost and cost-derived valuation | `reports.view` / `print` | Require `reports.view_financial` (or `products.view_cost`) |
| `GET /reports/pnl`, `/cash-flow`, `/balance-sheet`, `/financial-overview` | COGS, profit, cash, expenses | `reports.view` | Require `reports.view_financial` |
| `GET /reports/stock/export/*` | Cost-derived value | `reports.export` | Require `reports.view_financial` |
| `GET /reports/sales/export/*`, purchase export | Totals only (no unit cost) | `reports.export` | Verify no cost/profit fields |
| `GET /inventory/movements`, `/low-stock`, `/valuation` | Products/transactions with cost fields | `inventory.view` | Pages currently missing; fix presentation and field gates together |
| `GET /company/commissions/mine` | Own commission only | `commissions.view` | Correct |
| `GET /company/employees/{user}/capabilities` | Employee overrides/discount | `employees.manage` | Add self/ceiling policy |

---

## 10. Tenant isolation findings

**Verified good:**

- Company routes require an active company context; `CompanyScope` scopes company models; `BelongsToCompany` adds a global company filter.
- `CompanyResolver` requires **both** active company and active organization membership.
- Active company is resolved against accessible companies; inaccessible session company IDs are cleared.
- `SaleService` scopes list/detail to the viewer’s own sales unless `sales.view_all` is held; `salesman_id` attribution validates membership and permission.
- Commission pages use `forCompany()` and the mine endpoint filters by the authenticated user.
- Employee/capability endpoints verify the target is a member of the active company.
- Product export by IDs goes through the company-scoped search.
- M4 isolation tests cover cross-company reads/writes, records, stock, dashboards and reports.

**Residual risks:**

- `CompanyScope::allowsGlobalAccess()` permits global queries on workspace/platform/settings/utilities routes. This is intentional and gated by platform/org permissions, but it is a fail-open design if a new route is added to the allowlist without a gate.
- No confirmed cross-company cost/contact exposure; the issue is within-company permission granularity.
- `CompanyContext::permissions()` fallback is a permission-presentation issue, not a cross-tenant leak.
- Platform admins do not bypass company permissions; tests confirm.

---

## 11. Permission caching and invalidation

- No permission cache exists. `CompanyContext` is request-scoped; `ResolveCompanyContext` loads membership and computes effective permissions on every request.
- Changing a role, override or membership affects the **next request**. The capability save redirects/reloads, so the UI updates immediately afterward.
- Active company switch recalculates context and permissions; existing client state is cleared by the company-switch flow.
- `SettingService` caches general settings, not authorization. No permission invalidation issue found.
- The only stale/fail-open behaviour is `CompanyContext::permissions()` falling back to role defaults when the canonical set is empty.

---

## 12. Security risks and defect register

Severity follows the requested model: **Critical** = privilege escalation or cross-company sensitive access; **High** = unauthorized sensitive data or missing backend authorization; **Medium** = incorrect capability/visibility behaviour; **Low** = dead labels/consistency.

| ID | Feature | Defect | Evidence | Severity | Root cause | Recommended fix |
| --- | --- | --- | --- | --- | --- | --- |
| AUD-01 | Employee capabilities | A capabilities manager can grant themselves (or peers) any company permission, including settings/payout/delete | `EmployeeCapabilityController.php:53-78`; route `routes/web.php:386`; UI self row `Employees.tsx` | **Critical** (conditional on `employees.manage`) | No self-target guard, no grant ceiling, no role/discount reconciliation | Forbid self-edit; enforce actor grant ceiling; audit owner/admin changes; reconcile on role change |
| AUD-02 | Inventory | Cost, purchase price/value and cost-derived stock value exposed to salesman on list/mobile | `InventoryController.php:55`; `ProductList.tsx:145-192`; `ProductTable.tsx:44-63,153,192`; `ProductCardView.tsx:106`; `Product.php:22-38`; `CompanyStockService.php` overlay | High | `products.view_cost` never enforced; full models serialized; unconditional UI | Strip cost fields server-side unless `view_cost`; hide columns/cards/header value by same capability |
| AUD-03 | Product detail | Cost, margin, stock value, purchase unit cost/history and all sales history exposed | `ProductController.php:134-167`; `ProductDetails.tsx:94,293-321,368-369` | High | No field policy; sales history not scoped to own/all | Cost fields gated; purchase history requires purchase permission; sales history scoped to own unless `sales.view_all` |
| AUD-04 | Dashboard | Company purchases, expenses, profit, receivables, inventory value and recent sales delivered/displayed to salesman | `DashboardController.php:31-42`; `DashboardReportService.php:today()`; `Dashboard.tsx:83-90,179-206` | High | Only `dashboard.view` guards a company financial dashboard | Add/split financial dashboard permission; return salesman own-sales metrics only; strip unused `profit`/stock product payload |
| AUD-05 | Contacts | Current/opening balances and full transaction ledger exposed with `contacts.view` | `ContactController.php:index/show`; `ContactsList.tsx:103-104,131-134`; `ContactDetail.tsx:53,123,128` | High | `contacts.view_balance` unused; no field filtering | Gate balance fields/ledger by `view_balance`; decide phone sensitivity |
| AUD-06 | Sales history via products | Product page returns all sale items for the product, bypassing own-sales scoping | `ProductController.php:153-167` | High | Product detail bypasses `SaleService` viewer scope | Scope sale history to viewer or require `sales.view_all`; hide other customers’ data |
| AUD-07 | POS / sale print | Cost fields delivered to salesman in POS and sale detail/print props | `SaleController.php` posResponse/show/print; `SaleItem.php` cost_price; `SaleBill.tsx` maps purchaseCost | High | No `view_cost` gate on serialized item/product fields | Strip `cost_price` and product cost from POS/detail/print unless authorized |
| AUD-08 | Backend authorization | Override denial/grant is ignored for manual price overrides | `SaleService.php:257`; `CompanyContext.php:106-109` | High | `CompanyContext::can()` uses role profile, not effective permissions | Replace with `AuthorizationService::companyAllows` (or effective context set) |
| AUD-09 | Reports | `reports.view_financial` never enforced; P&L, cash, balance sheet, stock valuation visible with `reports.view` | `PermissionCatalog.php:66`; `routes/web.php:344-368`; `ReportController.php:financial/profit/stock`; `StockReport.tsx` | High | Dead permission | Require `view_financial` for financial reports and valuation fields; filter report cards |
| AUD-10 | Purchases/export | `purchases.view_cost` never enforced; purchase costs/export cost exposed | `PurchaseController.php:74-92`; `ProductExportController.php:14-16,74-77` | Medium | Dead permission | Gate unit-cost fields and export column by `view_cost` |
| AUD-11 | Discounts | Salesman default has no discount cap and no discount permission; null limit means unlimited | `SaleService.php:315-337`; `AuthorizationService.php:101-109`; `EmployeeCapabilityController` | High | Only optional per-user limit; no permission/default policy | Define `sales.apply_discount`/limit; default 0 or configured; enforce server-side |
| AUD-12 | Role changes | Overrides and discount limit survive role changes | `CompanyEmployeeController.php:147-156` | Medium | Update writes role/status only | Clear or reconcile overrides/limit on role change; audit |
| AUD-13 | Frontend permission consistency | Dashboard quick actions for Purchase/Payment/Expense/Return are visible to salesman despite lacking permissions | `Dashboard.tsx:69-72` (only Add Product filtered); backend routes deny | Medium | Filter incomplete | Gate all quick actions with `can(...)` |
| AUD-14 | Inventory routes | `/inventory/overview`, `/movements`, `/low-stock`, `/valuation` render missing React components | `InventoryController.php:79,93,108,143`; no matching files in `resources/js/Pages/inventory` | Medium | Route/component drift | Add components or remove routes; do not leave dead routes |
| AUD-15 | Permission presentation | Empty effective permission set falls back to role defaults in shared props | `CompanyContext.php:96-104`; `HandleInertiaRequests.php:89-90` | Medium | `permissions()` fallback | Return the canonical (possibly empty) set; never fall back to role defaults |
| AUD-16 | Dead capabilities | `products.view_cost`, `purchases.view_cost`, `reports.view_financial`, `contacts.view_balance`, `sales.view_own` are configuration that does nothing or is implicit | Catalog/map/UI only; search evidence | Medium | Unimplemented policy | Either enforce or remove from capability UI; document semantics |
| AUD-17 | Sales list/detail scoping | Sales list/detail correctly scopes by own/all; no defect found | `SaleService.php:32-40,516-530` | — | — | Keep; add tests |
| AUD-18 | Tenant isolation | No confirmed cross-company leak; company scope and membership checks are sound | `CompanyScope`, `CompanyResolver`, M4 tests | — | — | Keep; add cross-company cost/balance tests |

**Verified vs potential:** AUD-01 through AUD-16 are supported by direct code paths. AUD-01 is conditional on a user holding `employees.manage`. No runtime browser capture was made; backend prop assertions should be added as tests to convert these into executable evidence.

---

## 13. Recommended permission architecture

1. **Field-level authorization is mandatory.** Route permission alone is insufficient for sensitive fields. Introduce presenter/resource methods (or a small `SensitiveFields` service) that strip or include:
   - product cost fields (`default_purchase_cost`, `last_purchase_cost`, `opening_cost`, `average_cost`, `uncosted_qty`, `stock_value`);
   - sale item `cost_price`;
   - purchase item `unit_cost` / `total_cost`;
   - contact balances/opening/transactions;
   - dashboard financial aggregates and profit.
2. **Use one effective-permission resolver.** Controllers/services must call `AuthorizationService::companyAllows` (or a context method populated from the same effective set), never role-only checks.
3. **Fix the dead permissions rather than adding UI.** Decide semantics:
   - `products.view_cost` → product cost/value/margin + sale item cost;
   - `purchases.view_cost` → purchase unit cost and supplier pricing;
   - `reports.view_financial` → P&L, cash flow, balance sheet, financial overview, stock valuation;
   - `contacts.view_balance` → current/opening balances and ledger;
   - `sales.view_own` → explicit own-only scope (or remove and document `view` + not `view_all`).
4. **Add missing permissions/policies:**
   - a dedicated dashboard financial permission (or reuse `reports.view_financial`) and an own-sales dashboard for salesmen;
   - a discount permission/limit policy with a safe default (0 or configured), not “null = unlimited”;
   - explicit sale cost/profit visibility if product cost is not the right proxy.
5. **Capability safety:**
   - block self-capability edits;
   - enforce a grant ceiling (actor cannot grant permissions they do not hold);
   - clear/reconcile overrides and discount limits when a role changes;
   - optionally require an administrator/owner for payout/settings grants.
6. **Frontend mirrors, server enforces.** Add `usePermission` checks for cost columns, dashboard cards, contact balances and report cards; use the same permission names as the server. Never treat hidden UI as authorization.
7. **Keep tenant boundaries.** Preserve `CompanyScope`, company/organization membership checks and existing M4 isolation tests. Platform status must remain non-bypassing for company data.

---

## 14. Prioritized remediation plan

1. **P1 — Sensitive fields (cost/profit/balance):**
   - Add backend field filtering for product, sale item, purchase item, contact and dashboard payloads.
   - Gate inventory cost columns/header, product detail cost/margin/history, POS cost props, sale detail/print cost, stock reports/export, product export.
   - Add `usePermission('products','viewCost')` etc. to the corresponding UI.
2. **P1 — Dashboard and contact financial data:**
   - Split dashboard payload by permission; default salesman gets own-sales metrics only.
   - Gate contact balances/ledger by `contacts.view_balance`; gate purchase supplier balances.
3. **P1 — Capability and override security:**
   - Block self-capability edits and self-discount changes.
   - Enforce actor grant ceiling.
   - Reconcile overrides/limit on role change.
   - Fix `CompanyContext::can()` and empty-permission fallback.
4. **P1 — Discount policy and price override:**
   - Use effective permissions for price override.
   - Add a discount permission/default cap.
5. **P2 — Report/export granularity:**
   - Enforce `reports.view_financial` for financial reports/valuation and financial-derived exports.
   - Gate purchase cost CSV columns with `purchases.view_cost`.
6. **P2 — UI consistency and dead routes:**
   - Gate all dashboard quick actions.
   - Add or remove the missing inventory subroutes/components.
   - Update capability labels so no toggle promises unenforced behavior.
7. **P3 — Documentation/tests:**
   - Add the permission registry and field-visibility matrix to developer docs.
   - Add regression tests for every fixed defect.

---

## 15. Required automated tests

### Data-exposure tests (most important)

- Salesman GET `/inventory` → assert `default_purchase_cost`, `last_purchase_cost`, `average_cost`, `opening_cost`, `stock_value` are absent from `products.*`; grant `products.view_cost` → present.
- Salesman GET `/inventory/product/{id}` → assert no cost/margin fields, no purchase cost, no all-sales history; grant `view_cost` → cost present; grant `sales.view_all` → other sales history present only when authorized.
- Salesman GET `/sales/pos` → assert product cost fields absent.
- Salesman GET `/sales/{id}` and `/sales/{id}/print` → assert `items.*.cost_price` absent; receipt JSON already excludes it.
- Salesman GET `/contacts` and `/contacts/{id}` → assert `current_balance`/`opening_balance`/transactions absent unless `contacts.view_balance`.
- Salesman GET `/purchases/{id}` → 403 by default; with a `purchases.view` override and no `view_cost`, assert unit cost absent.
- Salesman GET `/reports/pnl`, `/reports/stock`, `/reports/cash-flow` → 403; with `reports.view` but no `reports.view_financial`, financial/valuation fields absent or 403.
- Salesman GET `/inventory/export.csv` → 403; a user with `products.edit` but no `view_cost` must not receive the Purchase Cost column.
- Salesman GET `/reports/stock/export/csv` with `reports.export` but no `view_financial` → no value/cost column.
- Dashboard: salesman GET `/` and `/api/dashboard/metrics` → assert `profit`, `financial`, company purchases/expenses/receivables and low-stock cost fields are absent; own-sales-only metrics remain.

### Override tests

- Explicit grant `products.view_cost` exposes cost; explicit deny removes it even for an Admin.
- `sales.view_all` grant/deny changes sale list/detail scope (existing test extended to data).
- Every permission denied → effective permissions empty; Inertia props do not fall back to role defaults; protected routes 403.
- Price override: Admin with `products.edit` denied is rejected; Salesman with `products.edit` granted is accepted.
- Role change Admin→Salesman (and reverse) → overrides/limit cleared or reconciled per chosen policy.
- Capability update on self → 403; capability grant outside actor’s ceiling → 403/422.
- Discount limit: set 0/5/100 and verify server enforcement; default policy test.

### Tenant-isolation tests

- User in Company A requests Company B product, sale, contact, report and export IDs → 404/403 and no fields.
- Same user with different overrides in A and B → each company’s cost/balance/financial visibility follows its own membership.
- Company switch invalidates/refreshes effective permissions and data props.
- Suspended/revoked membership removes all company data access.

### Positive/regression tests

- Admin retains cost, balance, financial report and export visibility.
- Salesman can still list own sales, create sales/POS, view own commission.
- Commission manage/payout boundaries remain unchanged.
- Settings/employee/capability pages continue to work for Admin.
- Existing M4 isolation suite remains green.

### Frontend tests

- ProductTable/Card/Detail hide cost/value/margin when `products.view_cost` is false.
- Dashboard hides financial cards/quick actions without permissions.
- Contacts hide balance columns/ledger without `view_balance`.
- Reports landing hides financial cards without `view_financial`.
- No button leads to a guaranteed 403 for default salesman.

---

## 16. Unresolved design decisions

1. **Salesman dashboard:** should a salesman see company-wide sales only, own sales only, or no financial dashboard? The current `dashboard.view` is too coarse.
2. **Cost visibility scope:** does `products.view_cost` cover sale item cost/profit and stock valuation, or are separate `sales.view_cost` / `inventory.view_value` permissions needed?
3. **Contact phone/balance:** is phone part of `contacts.view`, or should a `contacts.view_phone` permission exist? `view_balance` already exists but is unused.
4. **Discounts:** should the default salesman cap be 0, a configured company default, or per-employee only? Should applying a discount be a separate permission?
5. **Role changes:** clear all overrides, preserve only denials, or require explicit review? Choose one and enforce in `CompanyEmployeeController`.
6. **Capability delegation:** can an `employees.manage` holder grant permissions they do not hold? If yes, `employees.manage` is effectively owner-level; if no, implement a ceiling.
7. **Platform admins and company data:** should platform admins ever see company cost/financial data without company membership? Current answer is no; document it.
8. **Unused routes:** should `/inventory/overview`, `/inventory/movements`, `/inventory/low-stock`, `/inventory/valuation` be restored with components or removed?

---

## 17. Audit closure and limitations

- Every sensitive permission in `PermissionCatalog` was checked against routes/services/UI.
- The reported cost exposure is confirmed by code path: dead `view_cost` + full model serialization + unconditional rendering.
- Additional verified exposures: dashboard company financials, contact balances, product sales history, POS/sale cost fields, stock/financial reports, product export cost.
- No cross-company access was confirmed; company scoping and membership checks are structurally sound and covered by M4 tests.
- No authenticated browser screenshots were captured in this audit; evidence is from controllers, models, Inertia props, React source and route middleware. Runtime response assertions are listed as required tests.
- **No application, permission, database, navigation or commission code was changed in this audit.**

---

## 18. Implementation status (post-audit pass)

Implemented from the remediation plan:

- **Field-level visibility service** (`app/Domains/Authorization/SensitiveData.php`) strips cost, purchase cost, sale item cost, balances and movement cost from backend payloads when the caller lacks the corresponding capability.
- **Inventory**: product list/mobile/detail cost fields and cost-based stock value are removed from responses and hidden in the UI; purchase and sales history are permission-gated and sale history is scoped to own sales unless `sales.view_all` is held.
- **POS/sales**: product cost props are stripped from POS; sale detail/print responses strip item `cost_price`.
- **Contacts**: balance fields and transaction ledger are removed unless `contacts.view_balance`; UI columns/tabs are hidden accordingly. Supplier balances in purchase creation are stripped too.
- **Dashboard**: users without `reports.view_financial` receive own-sales metrics only; financial, inventory-value, profit, company purchases/expenses and receivables are not delivered. Dashboard quick actions are permission-filtered.
- **Reports**: financial reports, stock valuation, day book, party statements, customer/supplier ledgers and product ledger require `reports.view_financial`; stock exports require it. Reports landing hides financial cards.
- **Exports**: product CSV requires `products.view_cost` in addition to edit; UI disables the export without it.
- **Capabilities**: self-capability edits are blocked; grants are limited to capabilities the actor holds; role changes clear prior overrides and discount limits.
- **Permission context**: `CompanyContext::can()` and `permissions()` now honor the resolved effective set and no longer fall back to role defaults when the effective set is empty.
- **Price overrides**: the server now checks `AuthorizationService::companyAllows` so overrides are honored consistently.

Verification: **553 backend tests passed** with the same 9 pre-existing baseline failures; `npm run build` passes. New coverage lives in `tests/Feature/Authorization/SensitiveDataVisibilityTest.php`.

Deliberately deferred (needs a product decision or a separate change):

- A dedicated discount permission/default limit (currently `null` means unlimited; the discount policy is unchanged).
- Cost-field stripping for product **edit/create** forms and purchase-creation product pickers (default Admin paths; custom edit-only users still need a policy decision).
- Missing inventory subroute components (`Overview`, `Movements`, `LowStock`, `Valuation`).
- A formal permission registry UI/audit page and platform-admin per-permission roles.

