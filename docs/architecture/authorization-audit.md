# Invenos Multi-User Authorization, Roles & Permissions Audit

**Status:** Original audit — read-only when written; remediation applied separately on 2026-11-04  
**Date:** 2026-11-02  
**Scope:** Platform, organization, and company authorization; role and permission mappings; membership lifecycle; context isolation; frontend visibility; test coverage  
**Primary evidence:** Current repository files and route definitions

> This report distinguishes:
>
> - **Verified** — read directly from code, routes, tests, or schema.
> - **Confirmed finding** — a behavior visible in code and/or covered by an existing test.
> - **Potential risk** — a design gap that is not currently exploitable through a verified route.
> - **Unverified** — behavior that could not be established safely from the repository alone.

---

## 1. Executive Summary

Invenos has a **moderate-strength authorization model with strong company-level isolation and solid membership-lifecycle checks**, but its organization authorization surface is less mature than its catalog suggests.

### Strengths

- Company access requires both active organization membership and company membership.
- Platform administrator status does **not** bypass company permissions.
- Company roles are fixed and centrally mapped.
- Organization ownership transfer is owner-only in the service layer.
- Organization membership suspension/revocation removes organization and company access on the next request.
- Invitation tokens are hashed, single-use, expiring, and email-bound.
- Company isolation is implemented with model scopes, explicit guards, company-scoped uniques, and cross-company regression tests.
- Company and organization IDs supplied by users are not blindly trusted in the tested mutations.

### Material weaknesses (pre-remediation findings)

- **Organization routes enforce only `organization.admin`**; the granular organization permission catalog is not enforced per action.
- **`organization.view` is granted to organization members but no organization route permits member read-only access.**
- **Active organization and active company can diverge during initial context resolution**, even though the switch controllers now align them.
- **Company permission catalog and route enforcement are not one-to-one**: some permissions are dead, some lifecycle delete/archive actions require platform privileges despite company permission grants, and some frontend actions are shown without the corresponding backend permission.
- **Frontend permission checks are incomplete or inconsistent** for report exports/print and lifecycle actions.
- **No confirmed P0 authorization bypass was found in the current routes.**
- The current system is safe to extend for the existing fixed roles, but **not yet safe to expose custom/granular organization roles or broad user-administration UI** without fixing the gaps below.

### Remediation status (2026-11-04)

The authorization remediation plan was implemented after this audit. Current code now differs from the pre-remediation findings above:

- **Organization permissions are enforced per route** through `organization.permission`, while `organization.admin` remains the outer gate. Organization members remain fully blocked from organization administration.
- **`organization.view` is no longer granted to members.** Owner/Admin retain it for the organization overview.
- **Organization/company context is aligned.** When an organization is active, company resolution filters to that organization. When no organization is resolved, one accessible company may derive its organization; multiple companies do not cause an independent unrelated selection.
- **Dead permissions were removed** from the catalog and legacy maps: customer/supplier modules, `purchases.edit`, `sales.edit`, `sales.apply_discount`, `sales.override_price`, `sales.process_return`, `expenses.edit`, `expenses.delete`, and unused organization settings/role/deactivate entries.
- **Company settings use company-scoped `settings.view` / `settings.manage` permissions.** Platform `settings.access` remains separate and is never granted through company roles.
- **Report print/export/share and lifecycle delete controls now use server-derived permissions**; lifecycle controls additionally require the platform administrator flag.
- **`CompanyScope` now fails closed for unscoped HTTP operational queries** outside explicit workspace/organization/platform/settings/utilities/auth bypasses. Console and test execution retain intentional global access.
- **Lifecycle delete/archive remains platform-only.** Company delete permissions remain prerequisites for platform lifecycle actions, not standalone company authority.

### Product catalog governance update (2026-11-06)

- Product definitions are organization-owned shared resources.
- Product visibility remains governed by company `products.view`; product create/edit/archive/delete/generate-SKU now use the `catalog.manage` gate backed by `organization.catalog.manage`.
- Organization Admin and Owner roles receive `organization.catalog.manage`; ordinary company Admins do not.
- Platform administrator status does not bypass the organization catalog role. This preserves the existing no-bypass rule for company permissions.
- `CreateProductRequest` and `UpdateProductRequest` enforce the same catalog gate.
- Frontend `catalogManage` is shared by Inertia and hides catalog mutation actions without acting as a security boundary.
- Product catalog mutations are available in Workspace at `/workspace/catalog/products` through `organization.catalog.manage`. This route group does not require `company.required` or company membership.

Remaining limitations:

- Custom organization roles are still not implemented.
- Company roles remain fixed.
- Platform lifecycle actions require the relevant company permission as a prerequisite; this is intentional but should be documented in future UI administration work.
- The known pre-existing test baseline remains outside this remediation.

---

## 2. Verified Authorization Architecture

### 2.1 Identity layers

```text
Platform
  users.role = 'admin'  → platform administrator flag

Organization
  organization_user.role = owner | admin | member
  organization_user.status = active | suspended | revoked

Company
  company_user.role = admin | manager | cashier
  company_user has no status column; membership is presence/absence

Operational records
  company_id / organization_id ownership columns + model scopes
```

### 2.2 Platform administrator

- `User::isAdmin()` checks the legacy `users.role === 'admin'` value: `app/Models/User.php:31-34`.
- `AuthorizationService::platformAllows()` requires platform administrator status **and** a permission present in `PermissionCatalog::platformPermissions()`: `app/Domains/Authorization/AuthorizationService.php:24-28`.
- Platform gates are registered in `app/Providers/AppServiceProvider.php:50-70`.
- Platform administrator is independent of organization and company roles. It does not automatically grant organization administration or company access.
- `users.role` is not editable through a supported UI: `UserAdministrationController` returns a placeholder and all mutations return 501: `app/Http/Controllers/UserAdministrationController.php:10-22`.

### 2.3 Organization roles

`app/Domains/Organization/Enums/OrganizationRole.php:22-25`:

- `owner` — `isAdmin() === true`
- `admin` — `isAdmin() === true`
- `member` — `isAdmin() === false`

`app/Domains/Authorization/OrganizationRolePermissionMap.php:19-27`:

| Role | Effective organization permissions |
| --- | --- |
| Owner | All `PermissionCatalog::organizationPermissions()` |
| Admin | All organization permissions except `organization.ownership.transfer` |
| Member | `organization.view` only |

Organization authorization is contextual:

- `OrganizationContext` resolves the active organization and role: `app/Domains/Organization/OrganizationContext.php:22-90`.
- `EnsureOrganizationAdmin` calls `currentOrganizationAllows(..., 'organization.admin')`: `app/Http/Middleware/EnsureOrganizationAdmin.php:15-19`.
- `OrganizationResolver::roleFor()` reads the active membership status from `organization_user`: `app/Domains/Organization/Services/OrganizationResolver.php:50-63`.

### 2.4 Company roles

`app/Domains/Company/Enums/CompanyRole.php:7-12` defines exactly:

- `admin` — Company Admin
- `manager` — Manager
- `cashier` — Cashier

There are **no custom company roles** and no company role-management UI.

`app/Domains/Authorization/CompanyRolePermissionMap.php:77-122`:

- Admin receives all company permissions.
- Manager receives all company permissions except destructive deletes.
- Cashier receives the restricted cashier set.

Company authorization requires:

1. active company,
2. active organization,
3. active organization membership,
4. company membership,
5. a company role that grants the permission.

`AuthorizationService::companyAllows()` enforces this chain: `app/Domains/Authorization/AuthorizationService.php:41-62`.

### 2.5 Company/organization membership resolution

- `CompanyResolver::accessibleCompanies()` requires an active company, active organization, company membership, and active organization membership: `app/Domains/Company/Services/CompanyResolver.php:13-25`.
- `OrganizationResolver::accessibleOrganizations()` requires active organization status and active organization membership: `app/Domains/Organization/Services/OrganizationResolver.php:13-22`.
- `ResolveOrganizationContext` resolves organization session state on every request: `app/Http/Middleware/ResolveOrganizationContext.php:29-51`.
- `ResolveCompanyContext` resolves company session state on every request: `app/Http/Middleware/ResolveCompanyContext.php:47-69`.

---

## 3. Actual Role-Permission Matrix

Legend: **A** = Allowed, **D** = Denied, **C** = Conditional (see note), **—** = Not applicable.

| Capability | Platform Admin | Org Owner | Org Admin | Org Member | Company Admin | Manager | Cashier |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Platform organizations | A | D | D | D | D | D | D |
| Platform settings / utilities | A | D | D | D | D | D | D |
| Lifecycle / recycle bin | A | D | D | D | D | D | D |
| Organization profile/status read | C¹ | A | A | A² | D | D | D |
| Organization profile/status update | C¹ | A | A | D | D | D | D |
| Organization members read/manage | C¹ | A | A | D | D | D | D |
| Invitations | C¹ | A | A | D | D | D | D |
| Organization companies read/create/update | C¹ | A | A | D | D | D | D |
| Company member assignment | C¹ | A | A | D | D | D | D |
| Ownership transfer | C¹ | A | D | D | D | D | D |
| Organization audit log | C¹ | A | A | D | D | D | D |
| Organization switch | C¹ | A | A | D | D | D | D |
| Enter/use a company | C³ | C³ | C³ | C³ | C³ | C³ | C³ |
| Inventory view | C³ | C³ | C³ | C³ | A | A | A |
| Inventory adjustment | C³ | C³ | C³ | C³ | A | A | D |
| Sales view/create | C³ | C³ | C³ | C³ | A | A | A |
| Sales delete | C³ | C³ | C³ | C³ | A⁴ | D | D |
| Purchases view/create | C³ | C³ | C³ | C³ | A | A | D⁵ |
| Purchases delete | C³ | C³ | C³ | C³ | A⁴ | D | D |
| Expenses view/create | C³ | C³ | C³ | C³ | A | A | D⁶ |
| Reports view | C³ | C³ | C³ | C³ | A | A | A |
| Reports print/export | C³ | C³ | C³ | C³ | A | A | D |
| Contacts view | C³ | C³ | C³ | C³ | A | A | A |
| Contacts create/edit/delete | C³ | C³ | C³ | C³ | A | A | D |
| Clinic view | C³ | C³ | C³ | C³ | A | A | D |
| Clinic manage | C³ | C³ | C³ | C³ | A | A | D |
| Company settings | D⁷ | D | D | D | D | D | D |
| System audit | A | D | D | D | D | D | D |

Notes:

1. Platform admins do not automatically gain organization or company access. They need organization membership and, for company operations, company membership and a company role.
2. Organization members have `organization.view` in the role map, but **no route currently permits organization-member organization read access** because all organization routes require `organization.admin`. This is a catalog/route mismatch.
3. Requires active organization membership + active company membership. A platform admin still needs company membership and a company role; `AuthorizationServiceTest` verifies the platform admin does not bypass company permissions.
4. Company Admin has `sales.delete`/`purchases.delete`, but the controller additionally requires platform lifecycle authorization (`lifecycle.delete-sales`, `lifecycle.delete-purchases`). The effective result is **platform-only deletion**, not company-admin deletion.
5. Cashier has `purchases.view`, not `purchases.create`.
6. Cashier has `expenses.view`, not `expenses.create`, `expenses.edit`, or `expenses.delete`.
7. Current settings are platform/global settings accessible only through platform gates. No company-scoped settings implementation exists.

### 3.1 Company role permission sets

**Company Admin — all company permissions (46):**

```text
dashboard.view
products.view/create/edit/delete
inventory.view/adjust_stock
purchases.view/create/edit/delete/print
sales.view/create/edit/delete/process_return/apply_discount/override_price/print_invoice
customers.view/create/edit/delete
suppliers.view/create/edit/delete
expenses.view/create/edit/delete
reports.view/print/export
returns.view/manage
payments.view/create/delete
contacts.view/create/edit/delete
clinic.view/manage
```

**Manager — all company permissions except:**

```text
products.delete
purchases.delete
sales.delete
customers.delete
suppliers.delete
expenses.delete
payments.delete
contacts.delete
```

**Cashier — 14 permissions:**

```text
dashboard.view
products.view
inventory.view
purchases.view
sales.view/create/print_invoice
customers.view
suppliers.view
expenses.view
reports.view
payments.view/create
contacts.view
```

---

## 4. Permission Catalog Audit

Catalog: `app/Domains/Authorization/PermissionCatalog.php`

| Scope | Count | Source |
| --- | ---: | --- |
| Platform | 13 | `platformPermissions()` lines 17-34 |
| Organization | 16 | `organizationPermissions()` lines 36-56 |
| Company | 46 | `companyPermissions()` lines 58-76 |

Naming convention: `resource.action`, snake_case. Legacy route middleware pairs are converted with `Str::snake()`: `PermissionCatalog::companyPermission():82-85`.

### 4.1 Platform permissions and enforcement

| Permission | Enforced by |
| --- | --- |
| `settings.access` | `settings` route group |
| `utilities.access` | `utilities` route group |
| `platform.organizations.provision` | `/platform/organizations` route group |
| `lifecycle.delete-sales` | `SaleController@destroy` |
| `lifecycle.restore-sales` | Lifecycle/restore paths |
| `lifecycle.delete-purchases` | `PurchaseController@destroy` |
| `lifecycle.restore-purchases` | Lifecycle/restore paths |
| `lifecycle.delete-products` | `ProductController@destroy` |
| `lifecycle.archive-products` | `ProductController@archive/unarchive` |
| `lifecycle.archive-contacts` | Lifecycle/contact archive path |
| `lifecycle.view-recycle-bin` | `RecycleBinController@index` |
| `lifecycle.restore-recycle-bin` | `RecycleBinController@restore` / clinic restores |
| `lifecycle.permanent-delete` | `RecycleBinController@permanentDelete` / payment delete |

All platform permissions are gates, not `users.role` checks scattered through controllers, except platform page views that still receive the current administrator flag in Inertia props.

### 4.2 Organization permissions and enforcement

**Enforced at route level:** `organization.admin` only.

The following permissions exist in the catalog and are granted to roles but are **not referenced by route middleware or controllers**:

- `organization.view`
- `organization.update`
- `organization.members.view`
- `organization.members.invite`
- `organization.members.manage`
- `organization.roles.manage`
- `organization.companies.view`
- `organization.companies.create`
- `organization.companies.update`
- `organization.companies.deactivate`
- `organization.companies.members.manage`
- `organization.settings.view`
- `organization.settings.update`
- `organization.audit.view`
- `organization.ownership.transfer`

`organization.admin` is enforced by `EnsureOrganizationAdmin`, and `organization.ownership.transfer` is enforced indirectly by the owner-only service check in `OrganizationMembershipService::transferOwnership()`.

**Finding:** the organization permission catalog is effectively descriptive, not the enforcement boundary. The actual boundary is “current organization role is owner/admin.”

### 4.3 Company permissions with no effective route

Confirmed from `routes/web.php` and controllers:

| Permission | Observed status |
| --- | --- |
| `purchases.edit` | No purchase update route |
| `sales.edit` | No sale update route |
| `sales.apply_discount` | No route or controller check |
| `sales.override_price` | No route or controller check |
| `customers.view/create/edit/delete` | No customer-specific route; Contacts module uses `contacts.*` |
| `suppliers.view/create/edit/delete` | No supplier-specific route; Contacts module uses `contacts.*` |
| `expenses.edit`, `expenses.delete` | No routes/controllers |
| `settings.access` | Deliberately false for all company roles; platform-only |
| `sales.process_return` | Frontend uses this for return UI, but backend return routes require `returns.manage` |

Some of these are future capability reservations, but they are currently dead or partially duplicated. They should be documented as reserved or removed from the active catalog.

### 4.4 Permission evaluation freshness

- Company permissions are not stored in the session as authority; `CompanyContext` is hydrated from `company_user` on every request.
- Organization role is resolved from `organization_user` on every request.
- Inertia props are regenerated per request.
- Frontend `useAuth()` reads current props (`resources/js/features/auth/AuthContext.tsx:24-52`).

**Verified:** role changes affect the next request; there is no durable permission cache.

---

## 5. Backend Enforcement Audit

### 5.1 Route protection

| Route group | Context | Actual enforcement |
| --- | --- | --- |
| `/workspace` | `auth` | Authentication only; shared props expose only the user's accessible organizations/companies |
| `/no-company` | `auth` | Authentication only |
| `/company/switch` | `auth` | Accessible-company list + active organization membership |
| `/organization/*` | `auth`, `organization.required`, `organization.admin` | Coarse organization admin role; no per-action org permission |
| `/platform/*` | `auth`, `can:platform.organizations.provision` | Platform administrator |
| `/` and all operational modules | `auth`, `company.required`, plus company permission middleware | Company context + action permissions |
| `/settings/*` | `auth`, `can:settings.access` | Platform administrator |
| `/utilities/*` | `auth`, `can:utilities.access` | Platform administrator |
| Public invitation | token route | Valid invitation token |

Routes are defined in `routes/web.php:39-287`.

### 5.2 Company resource authorization

Company-level isolation is implemented through:

- Model scopes in `CompanyScope` and the `BelongsToCompany` / `BelongsToOrganization` traits (`app/Domains/Company/Services/CompanyScope.php:29-40`; `app/Models/Concerns/BelongsToCompany.php:12-14`; `app/Models/Concerns/BelongsToOrganization.php:12-14`).
- `CompanyGuard` for cross-record reference validation (`app/Domains/Company/Services/CompanyGuard.php:22-82`).
- Company-scoped query helpers and company-scoped unique indexes.
- M4 regression tests for cross-company lists, details, prints, PDFs, downloads, report artifacts, recycle bin, stock, contact links, payment links, return references, and updates/deletes.

**Confirmed:** no company-level IDOR was found in the current covered routes. Existing tests explicitly reject cross-company record lookup and cross-company mutations.

### 5.3 Company scope fail-open behavior

`CompanyScope::apply()` and `applyOrganization()` return the query **unfiltered when no active company context exists**:

`app/Domains/Company/Services/CompanyScope.php:29-40`

This is intentional for platform/CLI contexts but is a latent risk:

- Every current operational route is under `company.required`, so HTTP requests have context.
- Platform utilities and commands operate globally by design.
- A future operational route or service call outside `company.required` would silently query all companies.

**Finding type:** potential risk / defense-in-depth issue, not a confirmed current IDOR.

### 5.4 Organization resource authorization

Organization resources are scoped to the active organization:

- Organization profile: `OrganizationController` uses `OrganizationContext::requireOrganization()`.
- Audit: `OrganizationAuditController` filters `audit_logs.organization_id` to the active organization.
- Members: `OrganizationMembershipService` verifies the actor and target are members of the active organization.
- Invitations: `OrganizationInvitationService` verifies actor admin access and invitation organization.
- Companies: `CompanyManagementController::ensureCompanyBelongs()` rejects a company from another organization with 404.
- Ownership transfer: `OrganizationMembershipService::transferOwnership()` requires the active actor to be the organization owner and the target to be an active member.

**Confirmed:** cross-organization resource binding is checked in these flows.

### 5.5 Mutation authorization

Verified mutation controls:

- Company switching validates accessible-company membership.
- Organization switching validates administrable-organization membership.
- Organization membership changes are blocked for self and owner; last active admin protection exists.
- Company member synchronization requires at least one company admin and active organization membership.
- Invitations reject owner invitations, cross-organization company assignment, expired/revoked invitations, and email mismatch.
- Company/contact/product mutations validate company/organization ownership in the existing M4 guard/scope paths.

### 5.6 Role escalation

| Escalation path | Verdict |
| --- | --- |
| Change own platform role | No supported route; user admin is 501 |
| Assign self Organization Owner | Owner-only transfer path; service rejects non-owner |
| Assign another user Organization Owner through member update | Service rejects; owner role change requires transfer |
| Create another Organization Admin | Organization owner/admin can invite Admin; this is an intentional administrator capability |
| Assign Company Admin | Organization admin via company member sync; company admin cannot access this route |
| Modify company/organization directly via request IDs | Active organization and membership checks reject foreign records |
| Modify Spatie roles | No application route/use; Spatie remains dormant |

No verified privilege-escalation path was found for the current roles.

---

## 6. Membership Lifecycle Audit

### 6.1 Organization membership

Statuses: `active`, `suspended`, `revoked` (`app/Domains/Organization/Enums/OrganizationMembershipStatus.php`).

- Suspended/revoked memberships are excluded from `accessibleOrganizations()`.
- Company access also requires active organization membership (`CompanyResolver`).
- Sessions do not preserve membership authority; middleware re-resolves it every request.
- Existing tests confirm suspended/revoked members lose organization and company access.

### 6.2 Company membership

`company_user` has no status column (`app/Models/User.php:53-55`; migrations). Membership is either present or absent.

- Company sync replaces memberships for the selected company.
- Company member changes require at least one admin.
- Organization membership suspension/revocation leaves `company_user` rows in place but blocks access through organization membership checks.

**Open question:** if an organization membership is later reactivated, old company memberships automatically become usable again. This may be intended; no explicit revocation cleanup exists.

### 6.3 Invitations

Verified from `OrganizationInvitationService`:

- 60-character random token.
- SHA-256 token hash stored; plain token never persisted (`:91-104`).
- 7-day expiry.
- Single use via `accepted_at`.
- Revocation via `revoked_at`.
- Email match required on acceptance.
- Owner cannot be invited.
- Company preassignment must belong to the inviting organization and be active.
- Expired, revoked, accepted, inactive organization, and inactive company invitations are rejected.

### 6.4 Ownership and last-admin protection

- Owner transfer requires active owner; target active member; actor becomes admin; target becomes owner (`OrganizationMembershipService.php:161-207`).
- Admins cannot assign ownership (`:87-89`).
- Admin cannot change own membership (`:77-81`).
- Demoting/suspending the last active owner/admin is blocked (`:110-134`).
- Company sync requires at least one company admin (`CompanyManagementController.php:185-193`).

### 6.5 Invitation acceptance redirect

`InvitationAcceptanceController` redirects all successful acceptances to `dashboard` (`:58-60`, `:83-85`). An organization-only invitation (no company) therefore lands on the no-company flow rather than Workspace. This is a UX routing issue, not an authorization bypass.

---

## 7. Context Isolation Findings

### 7.1 Company access requires active organization membership

Verified: `CompanyResolver::accessibleCompanies()` requires active organization membership, active organization status, active company status, and company membership.

### 7.2 Independent active organization and active company

The request context is resolved in two middlewares:

- `ResolveOrganizationContext` resolves the active organization.
- `ResolveCompanyContext` resolves the active company from **all accessible companies**, without filtering by the active organization.

The switch controllers now align context:

- Company switch sets both `active_company_id` and `active_organization_id` (`CompanySwitchController.php:27-29`).
- Organization switch clears an incompatible company (`OrganizationSwitchController.php:56-65`).

However, initial resolution can still produce a company from one organization while the active organization is null or another organization:

- `CompanyResolver::resolve()` picks the first accessible company when no session company exists (`CompanyResolver.php:28-41`).
- `OrganizationResolver::resolve()` intentionally returns null when multiple organizations exist and no organization session is set (`OrganizationResolver.php:31-48`).
- `CompanyContextTest::test_multiple_companies_without_session_use_a_deterministic_first()` exercises two companies in two organizations and asserts only the company, not the organization.

**Impact:** a user who is an active member of both organizations can see a company in one organization while the organization prop is null or another organization. This is not an authorization bypass because the user is a member of both, but it creates misleading context and can hide/show organization administration incorrectly.

**Severity:** P1 context inconsistency, not confirmed data leakage.

### 7.3 Platform admin access to customer organizations

Platform admin status alone does not grant organization membership or company membership. A platform admin can create an organization and becomes its owner, but cannot enter an existing customer organization without membership. This is verified by `AuthorizationService` and `PlatformOrganizationTest`.

---

## 8. Frontend Authorization Audit

### 8.1 Shared props

`HandleInertiaRequests` shares:

- `auth.user.is_platform_admin`
- `company`
- `organization`
- `organizations` with role/is_admin
- `organizationAdmin` (current organization)
- `organizationRole`
- `organizationPermissions`
- `companies`
- `permissions` (current company's legacy nested map)

`app/Http/Middleware/HandleInertiaRequests.php:58-87`.

### 8.2 Frontend checks

- `useAuth()` reads company `permissions` from Inertia props and exposes `can` / `canModule`: `resources/js/features/auth/AuthContext.tsx:24-42`.
- `PermissionGuard` and `usePermission` use that map: `resources/js/features/auth/PermissionGuard.tsx:13-30`.
- Sidebar/module visibility uses `canModule`/`can`.
- Workspace administration uses `organizationAdmin` only.
- Platform Console uses `is_platform_admin`.

### 8.3 Confirmed frontend/backend mismatches

| Finding | Frontend | Backend | Impact |
| --- | --- | --- | --- |
| Organization granular permissions | `organizationPermissions` is shared but never consumed; Workspace checks only `organizationAdmin` | Organization routes enforce only `organization.admin` | Catalog and UI are not granular; future granular roles would not be represented |
| Report print/export | `ReportToolbar` always renders Print/Export/Share when report page is visible | Export/print routes require `reports.export` / `reports.print` | Cashier can see actions that return 403 |
| Sale delete | `SaleDetail` uses `authUser.role === 'admin'` | Requires `sales.delete` + platform lifecycle gate | Platform admin with cashier company role may see Delete but backend rejects; company admin with `sales.delete` cannot use it because lifecycle is platform-only |
| Purchase delete | `PurchaseDetail` uses platform role only | Requires `purchases.delete` + platform lifecycle gate | Same mismatch |
| Product delete/archive | `ProductDetails` uses platform role plus lifecycle flags | Requires product permission + platform lifecycle gate | UI can expose an action the current role cannot execute |
| Recycle Bin | `isAdmin` check | Platform lifecycle gates | UI is consistent for platform-only access, but the hardcoded platform role is a duplicate authorization path |

### 8.4 No frontend security boundary

Frontend visibility is correctly treated as UX only in the backend: routes still enforce context and permissions. The mismatches above are discoverability/UX defects and do not bypass backend authorization.

### 8.5 Stale frontend permissions

Permissions are recomputed on each Inertia response. There is no durable frontend permission cache. Company switching resets company-scoped client state.

---

## 9. Security Findings

### P0 — Critical

**No confirmed P0 finding.**

No verified route allows cross-company or cross-organization data access without the required memberships, and no verified role-escalation path was found.

### P1 — High

#### P1-1 — Organization authorization is coarse and does not enforce its permission catalog

- **Area:** organization authorization
- **Files:** `routes/web.php:57-72`; `EnsureOrganizationAdmin.php:15-19`; `OrganizationRolePermissionMap.php:19-27`; `PermissionCatalog.php:36-56`
- **Actual:** all organization actions require only `organization.admin`. The 15 other organization permissions are not checked per action. Member `organization.view` is not usable on any route.
- **Expected:** either enforce each organization permission or explicitly document organization administration as an all-or-nothing admin capability and remove the unused granular claims.
- **Impact:** current Owner/Admin roles behave mostly as intended, but any future granular organization role will be over-authorized. The catalog currently creates a false expectation of least privilege.
- **Type:** backend authorization design gap; tests/docs.

#### P1-2 — Active organization/company context can diverge during initial resolution

- **Area:** organization/company context
- **Files:** `ResolveOrganizationContext.php:43-51`; `ResolveCompanyContext.php:47-69`; `CompanyResolver.php:13-41`; `OrganizationResolver.php:31-48`
- **Actual:** organization resolution returns null for multiple accessible organizations without a session; company resolution independently picks the first accessible company from any accessible organization.
- **Expected:** active company should belong to the active organization, or the active organization should be derived from the active company and persisted before rendering.
- **Impact:** organization administration visibility and labels can mismatch the active company. This is a context/authorization UX error, not a verified data leak, because company access still requires active membership in both scopes.
- **Type:** backend context plus frontend props.

### P2 — Medium

#### P2-1 — Company lifecycle permissions are not the effective boundary

- **Files:** `routes/web.php:100-102,114,118,126`; `SaleController.php:95-99`; `PurchaseController.php:93-100`; `ProductController.php:186-225`; `AppServiceProvider.php:58-70`
- **Actual:** company roles grant `sales.delete`, `purchases.delete`, `products.delete`, `products.edit`, but delete/archive controllers also require platform lifecycle gates. Company admins cannot perform these actions despite the company permission map.
- **Impact:** misleading authorization matrix and frontend actions; not a bypass.
- **Type:** backend/frontend/test consistency.

#### P2-2 — Report export/print UI is broader than backend authorization

- **Files:** `resources/js/Pages/reports/components/ReportToolbar.tsx:99-140`; `routes/web.php:227,235-244`
- **Actual:** toolbar is not permission-gated; backend requires `reports.print`/`reports.export`. Cashier has `reports.view` only.
- **Impact:** cashier sees unavailable Print/Export/Share actions and receives 403.
- **Type:** frontend visibility.

#### P2-3 — Hardcoded platform-role checks for lifecycle actions

- **Files:** `SaleDetail.tsx:60,106`; `PurchaseDetail.tsx:67,124`; `ProductDetails.tsx:58,155-166`; `RecycleBin.tsx:27,182`
- **Actual:** `authUser.role === 'admin'` is used for lifecycle UI. This is a legacy platform flag, not the company permission model or lifecycle gate.
- **Impact:** platform admins with low company roles can see actions that fail; company admins with business permissions are excluded because lifecycle is platform-only.
- **Type:** frontend UX/consistency.

#### P2-4 — Dead/duplicated company permissions and role checks

- **Files:** `PermissionCatalog.php:58-76`; `CompanyRolePermissionMap.php:13-29`; `routes/web.php`
- **Actual:** `customers.*`, `suppliers.*`, `purchases.edit`, `sales.edit`, `sales.apply_discount`, `sales.override_price`, `expenses.edit`, `expenses.delete` are not enforced by routes. `sales.process_return` is a frontend check while routes use `returns.manage`.
- **Impact:** permission matrix overstates effective capabilities; future changes may assume checks that do not exist.
- **Type:** backend catalog, frontend, docs.

#### P2-5 — CompanyScope is fail-open outside company context

- **Files:** `CompanyScope.php:29-40`; `BelongsToCompany.php:12-14`; `BelongsToOrganization.php:12-14`
- **Actual:** no active company context means no filter. This is required for some platform/CLI operations but is not an explicit allowlist.
- **Impact:** any future operational route/service used outside `company.required` would silently see all companies. Current operational routes are protected; this is a defense-in-depth risk.
- **Type:** backend isolation design; tests.

#### P2-6 — Platform system audit can be global

- **Files:** `AuditLogController.php:14-20`, `:25-26`; `routes/web.php:281-286`
- **Actual:** platform admin without an active organization sees all audit logs; with an organization sees that organization's logs.
- **Impact:** intentional platform behavior, but it should be explicit in the platform security model and tested.
- **Type:** backend policy/documentation.

#### P2-7 — Missing authorization regression coverage

- No tests enforce the granular organization permission catalog.
- No test covers organization-member `organization.view` access because no such route exists.
- No test asserts context alignment when multiple organizations and multiple companies are both present without session state.
- No exhaustive route test for all company actions across Admin/Manager/Cashier.
- No test for company lifecycle delete/archive permission mismatch.
- No test for report toolbar visibility vs backend export/print authorization.
- No test for cross-organization invitation revoke or owner-transfer target-not-member edge cases (service code exists, but coverage is incomplete).

### P3 — Low

- Spatie `HasRoles` is installed on `User` but no application code assigns or checks Spatie roles/permissions; three role systems appear in the repository but only the custom platform/organization/company fields are active.
- `organizationPermissions` and `OrganizationContext::can()` are unused by current frontend code.
- `authorization-matrix.md` is stale in places: it describes `/` as `dashboard.view` via company context while the route has no explicit permission middleware, and it reflects the pre-M4 record-scope status.
- Invitation acceptance always redirects to the dashboard; organization-only invitations land in the no-company flow.
- Company memberships have no status column; suspension/revocation is modeled only at organization level.

---

## 10. Test Coverage Audit

### Existing relevant test files

- `tests/Feature/Authorization/AuthorizationServiceTest.php` — platform/org/company service behavior.
- `tests/Feature/Authorization/RouteAuthorizationTest.php` — cashier/manager route checks, platform no-bypass.
- `tests/Feature/Company/CompanyRoleTest.php` — company role map values.
- `tests/Feature/Company/CompanyContextTest.php` — company context resolution and stale session.
- `tests/Feature/Company/CompanyInertiaPropsTest.php` — shared company/perms props and visibility.
- `tests/Feature/Company/SecurityHardeningTest.php` — metrics, settings, utilities, cashier restrictions, inactive user.
- `tests/Feature/Company/CompanySwitchTest.php` — accessible/foreign/inactive company switches.
- `tests/Feature/Company/CompanyManagementTest.php` — company creation/update/member sync constraints.
- `tests/Feature/Company/OperationalReadIsolationTest.php`
- `tests/Feature/Company/OperationalWriteIsolationTest.php`
- `tests/Feature/Company/RecordAccessIsolationTest.php`
- `tests/Feature/Company/CompanyStockIsolationTest.php`
- `tests/Feature/Organization/OrganizationContextTest.php`
- `tests/Feature/Organization/OrganizationAdministrationTest.php`
- `tests/Feature/Organization/OrganizationMemberManagementTest.php`
- `tests/Feature/Organization/OrganizationInvitationTest.php`
- `tests/Feature/Platform/PlatformOrganizationTest.php`
- `tests/Feature/Settings/UserAdministrationTest.php`
- `tests/Feature/Workspace/WorkspaceNavigationTest.php`

### Coverage strengths

- Service-level role separation is covered.
- Organization ownership and member lifecycle have strong happy/negative coverage.
- Invitation token/email/expiry/revocation coverage is strong.
- Company context and cross-company M4 isolation have substantial coverage.
- Platform admin does not bypass company permissions is explicitly tested.
- Organization admin does not gain company access without membership is explicitly tested.

### Gaps

- No route-level test for every policy in the organization permission catalog.
- No test that organization members can (`organization.view`) or cannot view organization data; the route currently denies and the permission is untested.
- No test for the context mismatch between `active_organization_id` and `active_company_id` on initial multi-organization resolution.
- No test for stale permission behavior after a role change in an existing session (though middleware design suggests next-request re-evaluation).
- No test for all company route/action combinations.
- No test for report export/print button gating.
- No test for company lifecycle delete/archive effective platform-only behavior.
- No test for cross-organization invitations/revoke/ownership target failures beyond current happy/negative cases.
- No frontend component/unit tests; frontend authorization is only indirectly covered through Inertia props tests.
- Known pre-existing failure baseline: **343 passed / 13 failed** at the last recorded full-suite run before this audit; the 13 are pre-existing and unrelated to the authorization audit. This audit did not re-run or modify the suite.

---

## 11. Workspace / Company ERP / Platform Console Implications

| Experience | Authorization implication |
| --- | --- |
| Workspace | Visible to users with organization context/membership; organization admin tabs should use current-organization admin, not “any org admin.” Company launcher must only show accessible companies. |
| Company ERP | Entry requires active organization + company membership. Sidebar visibility can use company permissions; backend remains authoritative. |
| Platform Console | Platform admin only; platform admin does not automatically enter customer organizations. Platform settings/utilities are platform-global. |
| Company switching | Validate against accessible companies; align active organization when switching. |
| Organization switching | Only administrable organizations; clear incompatible company. |
| User administration | Current UI is intentionally disabled; do not build broad user/role editing before fixing organization granular enforcement and context consistency. |

---

## 12. Recommended Remediation Roadmap

### Phase 0 — Policy decisions (before code)

1. Decide whether organization permissions are truly granular or intentionally admin-only. This determines whether to enforce the catalog or simplify it.
2. Decide whether company lifecycle delete/archive is platform-only or delegable to company roles.
3. Decide whether platform system audit is global or organization-scoped when the platform admin has no organization.
4. Decide whether organization membership revocation should detach company memberships.

### Phase 1 — Authorization boundary fixes

1. Enforce organization permissions in middleware/controllers, or explicitly document and remove unused organization permissions.
2. Make active company and active organization context consistent during initial login/resolution and switching.
3. Add explicit `dashboard.view` enforcement or document that all company members may view the dashboard.
4. Align company lifecycle gates with the company permission catalog or remove company delete/archive grants.
5. Gate report print/export/share UI by `reports.print` / `reports.export`.
6. Replace frontend `authUser.role === 'admin'` checks with server-provided capability flags where lifecycle actions are involved.

### Phase 2 — Isolation hardening

1. Make `CompanyScope` fail closed for operational HTTP services, or introduce an explicit `withoutCompanyScope` platform bypass.
2. Add cross-organization and context-mismatch regression tests.
3. Add route/inventory authorization tests for every permission and role.
4. Add tests for organization member read-only permissions if that behavior is intended.
5. Add tests for report export/print and lifecycle UI/backend alignment.
6. Add tests for platform system audit scope.

### Phase 3 — Cleanup

1. Remove or mark reserved/dead permissions.
2. Remove or document Spatie `HasRoles` usage.
3. Update `authorization-matrix.md` to the current M4 route and record-scope state.
4. Replace invitation acceptance’s hardcoded dashboard redirect with the permission-aware destination if organization-only invitations should lead to Workspace.
5. Decide company membership status semantics.

---

## 13. Open Questions

1. Are organization permissions intended to become granular, or is “organization admin = all organization actions” the permanent design?
2. Should organization members have a read-only organization view? (`organization.view` currently exists but no route grants it.)
3. Should company admins be allowed to delete sales/purchases/products, or is lifecycle intentionally platform-only?
4. Should platform administrators see cross-organization system audit data when they have no active organization?
5. Should revoked organization members lose existing `company_user` rows, or should reactivation restore company access?
6. Should organization-only invitation acceptance land in Workspace instead of the dashboard/no-company flow?

---

## 14. Files and Components Inspected

### Authorization core

- `app/Models/User.php`
- `app/Models/Organization.php`
- `app/Models/Company.php`
- `app/Domains/Authorization/PermissionCatalog.php`
- `app/Domains/Authorization/OrganizationRolePermissionMap.php`
- `app/Domains/Authorization/CompanyRolePermissionMap.php`
- `app/Domains/Authorization/AuthorizationService.php`
- `app/Domains/Company/Enums/CompanyRole.php`
- `app/Domains/Organization/Enums/OrganizationRole.php`
- `app/Domains/Organization/Enums/OrganizationMembershipStatus.php`
- `app/Domains/Company/CompanyContext.php`
- `app/Domains/Organization/OrganizationContext.php`
- `app/Domains/Company/Services/CompanyResolver.php`
- `app/Domains/Organization/Services/OrganizationResolver.php`
- `app/Domains/Company/Services/CompanyScope.php`
- `app/Domains/Company/Services/CompanyGuard.php`
- `app/Models/Concerns/BelongsToCompany.php`
- `app/Models/Concerns/BelongsToOrganization.php`

### Middleware and routes

- `bootstrap/app.php`
- `app/Http/Middleware/EnsureCompanyContext.php`
- `app/Http/Middleware/EnsureCompanyPermission.php`
- `app/Http/Middleware/EnsureOrganizationContext.php`
- `app/Http/Middleware/EnsureOrganizationAdmin.php`
- `app/Http/Middleware/ResolveCompanyContext.php`
- `app/Http/Middleware/ResolveOrganizationContext.php`
- `app/Http/Middleware/HandleInertiaRequests.php`
- `app/Providers/AppServiceProvider.php`
- `routes/web.php`
- `routes/auth.php`

### Organization and platform flows

- `app/Http/Controllers/OrganizationController.php`
- `app/Http/Controllers/OrganizationAuditController.php`
- `app/Http/Controllers/OrganizationMemberController.php`
- `app/Http/Controllers/OrganizationInvitationController.php`
- `app/Http/Controllers/CompanyManagementController.php`
- `app/Http/Controllers/CompanySwitchController.php`
- `app/Http/Controllers/OrganizationSwitchController.php`
- `app/Http/Controllers/PlatformOrganizationController.php`
- `app/Domains/Organization/Services/OrganizationMembershipService.php`
- `app/Domains/Organization/Services/OrganizationInvitationService.php`
- `app/Http/Controllers/InvitationAcceptanceController.php`
- `app/Http/Controllers/UserAdministrationController.php`
- `app/Http/Controllers/AuditLogController.php`
- `app/Http/Controllers/Auth/AuthenticatedSessionController.php`

### Frontend authorization

- `resources/js/features/auth/AuthContext.tsx`
- `resources/js/features/auth/PermissionGuard.tsx`
- `resources/js/layouts/Sidebar.tsx`
- `resources/js/layouts/WorkspaceLayout.tsx`
- `resources/js/layouts/PlatformLayout.tsx`
- `resources/js/layouts/Header.tsx`
- `resources/js/layouts/BottomNav.tsx`
- `resources/js/features/navigation/UserMenu.tsx`
- `resources/js/components/CompanySwitcher.tsx`
- `resources/js/Pages/sales/SaleDetail.tsx`
- `resources/js/Pages/purchases/PurchaseDetail.tsx`
- `resources/js/Pages/inventory/ProductDetails.tsx`
- `resources/js/Pages/reports/components/ReportToolbar.tsx`
- `resources/js/Pages/utilities/RecycleBin.tsx`
- `resources/js/types/index.ts`

### Tests inspected

- `tests/Feature/Authorization/AuthorizationServiceTest.php`
- `tests/Feature/Authorization/RouteAuthorizationTest.php`
- `tests/Feature/Company/CompanyRoleTest.php`
- `tests/Feature/Company/CompanyContextTest.php`
- `tests/Feature/Company/CompanyInertiaPropsTest.php`
- `tests/Feature/Company/SecurityHardeningTest.php`
- `tests/Feature/Company/CompanySwitchTest.php`
- `tests/Feature/Company/CompanyManagementTest.php`
- `tests/Feature/Company/OperationalReadIsolationTest.php`
- `tests/Feature/Company/OperationalWriteIsolationTest.php`
- `tests/Feature/Company/RecordAccessIsolationTest.php`
- `tests/Feature/Company/CompanyStockIsolationTest.php`
- `tests/Feature/Organization/OrganizationContextTest.php`
- `tests/Feature/Organization/OrganizationAdministrationTest.php`
- `tests/Feature/Organization/OrganizationMemberManagementTest.php`
- `tests/Feature/Organization/OrganizationInvitationTest.php`
- `tests/Feature/Platform/PlatformOrganizationTest.php`
- `tests/Feature/Settings/UserAdministrationTest.php`
- `tests/Feature/Workspace/WorkspaceNavigationTest.php`

---

## 15. Final Assessment

**Authorization health:** Moderate.

**Safe to extend now:**

- Existing fixed organization roles (owner/admin/member).
- Existing fixed company roles (admin/manager/cashier).
- Workspace navigation and organization administration as currently scoped.
- Company isolation and membership lifecycle.

**Not yet safe without remediation:**

- Custom organization roles or a granular organization permission UI.
- Broad user administration/role editing.
- Delegating company lifecycle deletion/archival to company roles unless the lifecycle policy is intentionally changed.
- Any new operational route or service outside `company.required` without an explicit company-scope bypass decision.

The strongest part of the system is company isolation and membership lifecycle. The weakest part is the mismatch between the organization permission catalog and the actual coarse organization-admin enforcement, followed by context alignment and frontend/backend permission consistency.
