# Invenos M3 — Organization Administration & Multi-User Foundation Audit

**Status:** Read-only architecture audit  
**Scope:** Organization administration, organization/company membership, multi-user lifecycle, scoped roles and permissions, context resolution, frontend administration, security, auditability, and future reusability.  
**Constraint:** No application code, schema, migration, route, configuration, frontend, or test changes were made. This document is the only deliverable.

---

## A. Executive Summary

Invenos has a usable M1/M2 foundation, but it is **not yet a production-ready organization and multi-user administration layer**.

### What is genuinely implemented

- `Organization`, `Company`, `organization_user`, and `company_user` models/tables.
- Organization context with active/session selection, explicit multi-organization selection, and organization-admin middleware.
- Company context with membership validation, active/status checks, and company switching.
- Organization-scoped company management at `/organization/companies`.
- Company roles (`admin`, `manager`, `cashier`) with a server-side permission map.
- Organization roles (`admin`, `member`) with `organization.admin` enforcement.
- Inertia props for active company, active organization, accessible organizations, organization admin status, and company permissions.
- Tests for organization context, company context, company switching, company management, membership uniqueness, and compatibility.

### What is missing or unsafe

1. **User administration is not implemented on the backend.** Five `/settings/users` and `/settings/permissions` routes point at methods that do not exist on `SettingsController`.
2. **The user administration UI is a client-only mock** backed by `resources/js/data/users.ts`, not the database. It even ships hardcoded mock passwords in the client bundle.
3. **Organization membership administration does not exist.** There is no organization member list, invite, role assignment, suspension, removal, or last-admin guard. Organization admin roles are currently only assigned by migration/backfill or direct database work.
4. **No invitation lifecycle exists.** Company membership can silently create organization membership for an arbitrary existing user.
5. **No membership status model exists.** Organization and company memberships have roles but no active/suspended/revoked status.
6. **No organization owner or recovery model exists.** An organization can become administratively unreachable without a platform recovery path.
7. **Authorization is fragmented.** `users.role`, Spatie `HasRoles` with 35 unused permissions, `organization_user.role`, and `company_user.role` all coexist. Only the scoped role maps are actually enforced for company operations.
8. **Several operational routes lack permission middleware.** Some company roles are enforced only by hidden frontend controls (returns, payments, contacts, clinic, several show/print/download endpoints).
9. **Organization/company settings do not exist.** `settings` is one global JSON row.
10. **No operational data isolation exists.** The live database has no `company_id` or `organization_id` outside the foundation tables.
11. **Membership and role changes are not audited.** `audit_logs` only covers lifecycle and backup events.
12. **Registration is broken and uncontrolled.** `RegisteredUserController` omits the required `username`, `Auth/Register.tsx` does not exist, and there is no invitation-only onboarding policy.

### Current test baseline

The targeted foundation/company/settings suites currently pass:

```text
Organization + Company + Foundation + Settings
102 passed, 473 assertions
```

The last full-suite run in this workspace was:

```text
240 passed, 28 failed
```

The 28 failures are pre-existing and unrelated to this audit: stale `UserFactory` missing `username`, Auth/Profile tests, missing architecture directories, Branding tests, report-shape assertions, soft-delete cascade expectations, and insufficient-stock expectations. They must not be confused with M3 regressions.

**Verdict:** The organization/company context work is directionally correct. The multi-user administration layer is still largely scaffolding and must be completed before operational company scoping, warehouses, manufacturing, or tailoring.

### M3-0 implementation status (current)

M3-0 has now implemented the foundation cleanup and authorization layer described in this audit. The audit remains the pre-implementation baseline; this section records what changed.

| Area | M3-0 status |
| --- | --- |
| Central authorization | `AuthorizationService`, `PermissionCatalog`, `OrganizationRolePermissionMap`, `CompanyRolePermissionMap` implemented. |
| Platform role | `users.role` remains platform-only; platform admin no longer bypasses company permissions. |
| Organization role | `organization_user.role` is enforced through the organization permission map. |
| Company role | `company_user.role` maps to canonical permissions; legacy Inertia permission shape preserved. |
| Spatie | Teams remain disabled; no new Spatie checks; package remains dormant. |
| Route protection | Returns, payments, contacts, clinic, prescription images, product/purchase/sale deletes, sales print/PDF, purchase print, report exports/share/download, and utilities were protected. |
| Broken routes | `contacts/{id}/edit`, `contacts/{id}/ledger`, `payments.printReceipt`, `reports.share.download`, and the five user-admin methods were fixed, replaced, or removed. |
| Mock user administration | Mock data/pages removed; `/settings/users` and `/settings/permissions` now show a clear placeholder; mutations return 501. |
| Registration | Public registration returns 403 (invitation-only); verification routes removed from the current onboarding path. |
| UserFactory / auth | Factory now supplies `username`, `role`, `active`; `last_login` updates on successful login. |
| Tests | Full suite improved from 240 passed / 28 failed to **274 passed / 13 failed**. The remaining 13 failures are the same pre-existing categories. |
| Still out of scope | Organization member lifecycle, invitations, ownership transfer, organization settings, company member lifecycle UI, operational company scoping, warehouses, manufacturing, tailoring. |

See `docs/architecture/m3-authorization-foundation.md` and `docs/architecture/authorization-matrix.md` for the implemented details.

### M3-A implementation status (current)

M3-A establishes the organization administration foundation:

- Organization profile fields: legal name, email, phone, address, website.
- Organization status: `active`, `inactive`, `suspended`.
- Organization preferences: currency, timezone, date format.
- Organization-scoped audit events and audit view.
- Platform organization provisioning at `/platform/organizations`.
- Organization navigation: Overview, Companies, Audit Log.
- Last-administrable-organization suspension guard.
- Additive migrations for organization profile/settings, suspended status, and `audit_logs.organization_id`.

See `docs/architecture/m3-a-organization-administration.md` for implementation details.

### M3-B through M3-G implementation status (current)

The remaining M3 phases are now implemented:

- **M3-B — Organization membership lifecycle:** active/suspended/revoked membership statuses, owner/admin/member roles, organization member list, role/status administration, self-change guard, last-owner/active-admin guard, ownership transfer, and organization-scoped audit events.
- **M3-C — Invitations:** hashed single-use tokens, seven-day expiry, email delivery attempt, shareable link fallback, organization/company preassignment, new-user and existing-user acceptance, revocation, and invitation audit events.
- **M3-D — Scoped authorization:** centralized `AuthorizationService` and permission catalog from M3-0, now covering owner/admin organization roles and company access administration boundaries.
- **M3-E — Company access administration:** company membership can only be assigned to active organization members; company roles and removal remain organization-admin controlled; suspended/revoked organization members cannot receive company access.
- **M3-F — Administration UI:** Organization Overview, Members, Invitations, Companies, Audit Log; Platform Organizations; legacy settings user routes now point users to the organization-scoped administration.
- **M3-G — Security/regression:** route authorization matrix, invitation token security, membership guards, new feature tests, and full-suite regression.

Documentation:

- `docs/architecture/m3-b-organization-membership.md`
- `docs/architecture/m3-c-invitations.md`
- `docs/architecture/m3-e-f-company-access-administration.md`
- `docs/architecture/authorization-matrix.md`

Final full-suite result:

```text
307 passed, 13 failed
```

The 13 failures remain the same pre-existing categories: Architecture, Branding, Dashboard report shape, Database cascade, ExampleTest, Profile route/UI, Reports shape, and insufficient-stock.

Still out of scope:

- Operational `company_id` scoping (M4).
- Company membership status separate from organization membership status.
- Company-scoped member administration route.
- Platform settings/utilities without a company.
- Warehouse/manufacturing/tailoring modules.

---

### M4 planning reference

The operational company-isolation audit and implementation specification are:

- `docs/architecture/m4-0-operational-company-isolation-audit.md`
- `docs/architecture/m4-operational-isolation-matrix.md`

M4-A ownership/migrations are implemented; M4-B through M4-G are not. These documents are the planning baseline for operational `company_id` ownership, company-scoped queries/mutations, inventory balances, IDOR protection, and company-scoped reports.

---

## B. Existing Implementation

### B.1 Backend models and tables

| Entity | File | Actual state |
| --- | --- | --- |
| User | `app/Models/User.php` | Uses `HasFactory`, `HasRoles`, `Notifiable`, `SoftDeletes`. Has `organizations()` and `companies()` pivots. Has legacy `role` and `active`. Does **not** implement `MustVerifyEmail`. |
| Organization | `app/Models/Organization.php` | `name`, `code`, `status`, timestamps, soft deletes. `companies()`, `users()` with pivot `role`. No owner, contact, address, logo, or settings relation. |
| Company | `app/Models/Company.php` | `organization_id`, `name`, `code`, `legal_name`, `status`, timestamps, soft deletes. `users()` with pivot `role`. No settings relation. |
| Organization membership | `organization_user` | `id`, `organization_id`, `user_id`, `role` (`admin`/`member` default `member`), timestamps. Unique `(organization_id, user_id)`. No status, invited/joined/revoked timestamps. |
| Company membership | `company_user` | `id`, `company_id`, `user_id`, `role` (`admin`/`manager`/`cashier` default `cashier`), timestamps. Unique `(company_id, user_id)`. No status timestamps. |
| Settings | `settings` | One JSON `values` row. No organization/company scope. |
| Audit log | `audit_logs` | `user_id`, `event`, `auditable_type`, `auditable_id`, `description`, `reason`, `ip_address`, `created_at`. No organization/company scope. |

### B.2 Live database evidence

Verified against the current live database:

- 1 organization: `Khalsa Pansar and Dry Fruit Store`, code `DEFAULT`, active.
- 1 company: same name, code `MAIN`, active.
- 2 organization memberships:
  - User 1: `admin`
  - User 2: `member`
- 2 company memberships:
  - User 1: `admin`
  - User 2: `cashier`
- 2 users: `mahinder` (`admin`, active), `saleem` (`salesman`, active).
- 1 Spatie role: `admin`.
- 35 Spatie permissions.
- 35 role-permission mappings.
- 0 direct user-permission assignments.
- Only User 1 has a Spatie role assignment.
- 73 audit log rows, all from lifecycle/backup behavior, not membership administration.
- `information_schema` finds `organization_id` only on `companies` and `organization_user`, and `company_id` only on `company_user`. There is **no operational `company_id` or `organization_id`** on sales, purchases, expenses, products, inventory, contacts, or reports.

### B.3 Context implementation

| Component | File | Actual behavior |
| --- | --- | --- |
| `OrganizationContext` | `app/Domains/Organization/OrganizationContext.php` | Scoped container binding. Holds current organization, accessible organizations, current role. `organization()`, `organizationId()`, `accessibleOrganizations()`, `role()`, `isAdmin()`, `requireOrganization()`. Does not depend on `CompanyContext`. |
| `OrganizationResolver` | `app/Domains/Organization/Services/OrganizationResolver.php` | Loads active, non-deleted organizations where the user has membership. Resolves session organization, auto-selects only when exactly one organization is accessible, otherwise returns null. Filters admin organizations by organization role. |
| `ResolveOrganizationContext` | `app/Http/Middleware/ResolveOrganizationContext.php` | Global web middleware. Clears for guests/inactive/deleted users. Uses `active_organization_id`, removes invalid IDs, writes the auto-selected single organization to the session, and sets the scoped context. |
| `EnsureOrganizationContext` | `app/Http/Middleware/EnsureOrganizationContext.php` | Redirects HTML requests to `/organization/select` or returns 403 for JSON. |
| `EnsureOrganizationAdmin` | `app/Http/Middleware/EnsureOrganizationAdmin.php` | Requires `OrganizationContext::isAdmin()`, based on `organization_user.role = admin`. |
| `CompanyContext` | `app/Domains/Company/CompanyContext.php` | Scoped binding. Holds active company, accessible companies, current company role, and derives its organization from the active company for display. Exposes company permissions. |
| `CompanyResolver` | `app/Domains/Company/Services/CompanyResolver.php` | Accessible companies require active company, active organization, company membership, and organization membership. Session company is used when valid; otherwise first accessible company is selected deterministically. |
| `ResolveCompanyContext` | `app/Http/Middleware/ResolveCompanyContext.php` | Global web middleware. Logs out inactive/deleted users. Clears invalid session company IDs. Sets `CompanyContext`. |
| `BusinessContext` | `app/Services/BusinessContext.php` | Dead code. Static singleton with hardcoded `id='1'`, `name='Invenos'`. Not referenced outside itself and an architecture existence test. |

### B.4 Organization administration routes and controller

`routes/web.php` registers organization administration outside `company.required`:

```text
auth
organization.required
organization.admin
    GET  /organization/companies
    POST /organization/companies
    PUT  /organization/companies/{company}
    POST /organization/companies/{company}/members
```

`OrganizationSwitchController` provides `/organization/select` and `/organization/switch`. It only allows organizations where the user has organization `admin` role.

`CompanyManagementController` uses `OrganizationContext`, not `CompanyContext`, for authorization. It:

- Lists companies in the active organization.
- Creates companies and makes the creator organization admin and company admin.
- Updates company details/status.
- Syncs company members and company roles.
- Adds selected users to the organization as `member` if they are not already members.
- Prevents a company from having zero company admins.
- Prevents deactivating the active company without switching first.
- Rejects cross-organization company IDs with 404.

This is a correct organization-scoped boundary. It is **not** a complete organization administration interface: it only manages companies and company membership.

### B.5 Authentication and user lifecycle

| Capability | Actual state |
| --- | --- |
| Login | Session-based `web` guard. `LoginRequest` accepts email or username and requires `active = 1`. Inactive users cannot authenticate. |
| Logout | Invalidates session and regenerates CSRF token. |
| Inactive session | `ResolveCompanyContext` logs out a user whose `active` flag becomes false or whose account is soft-deleted. |
| Soft delete | `User` uses `SoftDeletes`; records are preserved. |
| `last_login` | Column exists but is not updated at login. |
| Registration | `GET/POST /register` exists and is guest-only. `RegisteredUserController` creates only `name`, `email`, `password`; it omits required `username`. It defaults `role=salesman` and `active=true` by database defaults. No organization/company membership is created. |
| Registration page | `RegisteredUserController` renders `Auth/Register`, but `resources/js/Pages/Auth/Register.tsx` does not exist. Only `Auth/Login.tsx` exists. |
| Email verification | Routes exist, but `User` does not implement `MustVerifyEmail`; verification is not enforced by the model. |
| Password reset | Standard Laravel reset flow. No organization/user-status-specific handling. |
| Account suspension | No distinct suspended state. `active=false` is the only block. |
| Account deactivation | No distinct deactivated state. Soft delete preserves records. |
| Invitations | None. No invitation model, table, routes, tokens, expiry, or acceptance. |

### B.6 Authorization implementation

There are four coexisting mechanisms:

1. **`users.role`** (`admin` / `salesman`)
   - `User::isAdmin()`.
   - Gates: `settings.access`, `utilities.access`, all `lifecycle.*`.
   - This is a platform/global role, not an organization or company role.

2. **Spatie Laravel Permission**
   - `User` uses `HasRoles`.
   - `config/permission.php` has `teams = false`.
   - DatabaseSeeder creates one `admin` role, 35 permissions, and assigns the role to User 1 only.
   - No route, controller, policy, or middleware checks Spatie permissions.
   - No direct user permissions exist.
   - This is effectively dormant and should not be expanded as a parallel system.

3. **Organization roles**
   - `organization_user.role`: `admin` / `member`.
   - `OrganizationRole` has no permission map; admin is a coarse boolean gate.
   - `organization.admin` middleware protects `/organization/*`.

4. **Company roles**
   - `company_user.role`: `admin` / `manager` / `cashier`.
   - `CompanyRole` contains hardcoded module/action permissions.
   - `company.permission` middleware protects selected routes.
   - Inertia shares the permission map.
   - Frontend `useAuth()` uses server permissions and `is_platform_admin`; platform admins bypass company permissions.

**Important:** Company roles are not a Spatie team. Organization and company roles are independent. This is the right direction, but the coexistence of `users.role`, Spatie, and scoped pivots is still an authorization fragmentation risk.

### B.7 Route-level authorization coverage

Verified route behavior:

- Organization routes: `organization.required` + `organization.admin`.
- Company routes: `auth` + `company.required`; selected modules have `company.permission:*`.
- Settings: `auth` + `company.required` + `can:settings.access`.
- Utilities audit/system health: global `can:utilities.access`.
- Lifecycle actions: lifecycle gates, all backed by `users.role = admin`.

Gaps:

- `/returns/*` has no `company.permission:sales,processReturn`.
- `/payments/*` has no payment permission middleware.
- `/contacts/*` has no company permission middleware.
- `/clinic/*` has no permission middleware.
- Several `show`, `print`, `pdf`, `download`, `destroy`, and `archive` routes inherit only a module-view permission, not action-specific permissions.
- Prescription image API routes are authenticated and company-required but do not scope records to the active company/owner; record IDs can be tampered with.
- CompanyRole defines `sales.processReturn`, `sales.applyDiscount`, `sales.overridePrice`, `sales.printInvoice`, `inventory.adjustStock`, etc., but not every corresponding route enforces them.
- `CompanyRole` defines `settings.access = false`; the settings route still uses the global `settings.access` gate, not a company permission.

### B.8 Frontend administration

| Component | File | Actual state |
| --- | --- | --- |
| Auth context | `resources/js/features/auth/AuthContext.tsx` | Server-backed via Inertia props. `can()` / `canModule()` read shared company permissions. Platform admin bypass via `is_platform_admin`. |
| Shared props | `app/Http/Middleware/HandleInertiaRequests.php` | Shares user summary, company, organization, accessible organizations, `organizationAdmin`, `organizationRole`, company permissions, settings, flash. |
| Company switcher | `resources/js/components/CompanySwitcher.tsx` | Server companies, switch endpoint, organization-admin manage link, POS storage confirmation. |
| Navigation | `resources/js/layouts/Sidebar.tsx` | Organization section appears when the user administers any organization. Company modules filter by server permissions. Settings/utilities use platform-admin checks. |
| Organization companies page | `resources/js/Pages/Organization/Companies.tsx` | Server-backed companies, company create/edit/status, company member/role sync, organization selector. |
| Organization selection | `resources/js/Pages/Organization/SelectOrganization.tsx` | Server-backed organization cards for users who administer multiple organizations. |
| Users list | `resources/js/Pages/settings/UsersList.tsx` | **Mock data only.** Imports `getUsers`, `updateUser`, `deleteUser` from `resources/js/data/users.ts`. Not connected to backend. |
| User form | `resources/js/Pages/settings/UserForm.tsx` | **Mock data only.** Imports `getUser`, `addUser`, `updateUser`, `updatePermissions` from the mock store. |
| Permissions page | `resources/js/Pages/settings/Permissions.tsx` | **Mock data only.** Imports `getUser`, `updatePermissions` from the mock store. |
| Mock user store | `resources/js/data/users.ts` | In-memory users, mock passwords (`admin`, `1234`), mock permission sets, client-side `can()` helpers. This file is still imported by the users UI. |
| Settings users route | `routes/web.php` | Routes exist to `SettingsController@users`, `storeUser`, `updateUser`, `permissions`, `updateUserPermissions`. **None of these methods exist.** |
| Frontend permission guard | `resources/js/features/auth/PermissionGuard.tsx` | Cosmetic/server-prop-based. It is not a substitute for backend authorization. |

### B.9 Tests

Existing relevant suites:

- `tests/Feature/Organization/OrganizationContextTest.php` — 17 passing tests covering no-company organization admin, multi-organization selection, organization switching, inactive/soft-deleted organizations, revoked company membership, context isolation, company-switch non-escalation.
- `tests/Feature/Company/CompanyContextTest.php` — company resolution, membership, org membership requirement, statuses, context isolation.
- `tests/Feature/Company/CompanySwitchTest.php` — accessible/foreign/inactive/company without org membership.
- `tests/Feature/Company/CompanyManagementTest.php` — organization company creation/update/member sync, cross-organization rejection, company admin retention.
- `tests/Feature/Company/SecurityHardeningTest.php` — inactive login/session, metrics, settings, lifecycle, selected company permissions.
- `tests/Feature/Foundation/*` — organization/company models, membership uniqueness, backfill, compatibility.
- `tests/Feature/Settings/SettingsTest.php` — global settings service/HTTP.

Missing tests are listed in section L. There are no tests for organization member administration, organization role assignment, invitations, ownership transfer, account suspension, role-based route coverage across all modules, or user administration.

---

## C. Current Architecture Diagram

```mermaid
flowchart TD
    U[User]
    OU[organization_user<br/>role: admin / member]
    CU[company_user<br/>role: admin / manager / cashier]
    O[Organization<br/>status]
    C[Company<br/>status]
    R[users.role<br/>admin / salesman]
    S[Spatie roles & permissions<br/>35 permissions, teams=false]
    OC[OrganizationContext<br/>scoped]
    CC[CompanyContext<br/>scoped]
    OA[organization.admin]
    CP[company.permission]
    CR[CompanyRole permission map]

    U --> OU
    O --> OU
    U --> CU
    C --> CU
    O --> C

    U --> R
    R --> G[Global gates<br/>settings / utilities / lifecycle]
    U -. HasRoles .-> S

    O --> OC
    C --> CC
    OC --> OA
    CC --> CP
    CP --> CR
    CR --> P[Inertia permission props]
```

Actual boundary status:

- Organization routes are outside `company.required` and use `OrganizationContext`.
- Company management uses `OrganizationContext`.
- Company switching remains user-context-scoped.
- Company operations require `company.required`, but operational records are not company-scoped.
- Organization administration is limited to companies; organization profile, members, roles, invitations, ownership, and settings are absent.

---

## D. Target Architecture Diagram

```mermaid
flowchart TD
    U[User / Platform Identity]
    P[Platform Administration<br/>separate from organizations]
    O[Organization]
    OM[organization_user<br/>owner / admin / member<br/>active / suspended / revoked]
    I[Invitation<br/>org-scoped, optional company preassignment]
    C[Company]
    CM[company_user<br/>company_admin / manager / cashier / accountant<br/>active / suspended / revoked]
    W[Warehouse future]
    WM[warehouse_user future<br/>role + status]
    OS[Organization settings]
    CS[Company settings]
    SC[ScopedAuthorization<br/>single effective authorization service]
    PC[Permission catalog<br/>resource.action]
    A[Audit events<br/>organization + company + actor]

    U --> P
    U --> OM
    O --> OM
    O --> I
    O --> C
    U --> CM
    C --> CM
    O --> OS
    C --> CS
    O --> W
    W --> WM
    OM --> SC
    CM --> SC
    WM --> SC
    SC --> PC
    SC --> A
```

Target rules:

- **Platform** administration is not organization administration.
- **Organization** owns companies, organization membership, invitations, organization settings, and future warehouses.
- **Company** owns operational data, company membership, company roles, and company settings.
- **Warehouse** will use the same scoped-membership pattern; it should not introduce a separate permission framework.
- A user may hold different roles in different organizations and companies.
- Organization membership does not grant company access.
- Company membership does not grant organization administration.
- Every scoped action resolves through one permission catalog and one authorization service.

---

## E. Gap Analysis

| Capability | Existing | Required | Gap | Priority |
| --- | --- | --- | --- | --- |
| Organization creation | Model/table works; tests create directly | Platform or controlled organization provisioning | No HTTP/controller/UI path | High |
| Organization profile | `name`, `code`, `status` only | Legal/display name, contact, address, logo, status | Partial schema; no management UI/API | High |
| Organization administration auth | `organization_user.role=admin` + middleware | Owner/admin/member roles with permission checks | Coarse boolean; no permission catalog | High |
| Organization members | Pivot only; no admin route | List, invite, role change, suspend/revoke, last-owner guard | Entire layer missing | Critical |
| Organization administrator assignment | Migration/backfill only | Explicit assignment/removal with guardrails | No route/UI/service | Critical |
| Organization ownership | None | Owner role/field, transfer, recovery | Absent | High |
| Organization suspension | `status` column only | Status management + session/context handling | No route/UI/service | High |
| Organization settings | Global `settings` row | Organization-scoped settings | Absent | High |
| Organization access without company | Supported and tested | Preserve | Implemented | — |
| Multi-organization context | Session selection, explicit selector | Durable preference, member portal | Partial; session-only | Medium |
| Company creation/update | Organization-scoped controller | Preserve | Implemented | — |
| Company membership admin | Company member sync by organization admin | Organization-member picker, company roles, suspend/revoke, status | Partial; accepts any user; no status | High |
| Company membership requires org membership | Resolver enforces read access | Service/database invariant for writes | Not enforced at write/DB level | High |
| Membership status | None | Active/suspended/revoked with timestamps | Absent | High |
| Invitations | None | Create/send/accept/expire/revoke, secure tokens | Entire layer missing | Critical |
| User lifecycle | `active` boolean + soft delete | Invited/active/suspended/deactivated; session invalidation; last login | Partial; no invitation/suspension distinction | High |
| Scoped roles | Org admin/member; company admin/manager/cashier | Owner/admin/member; company roles incl. future accountant; warehouse roles later | Partial; hardcoded enums | High |
| Scoped permissions | CompanyRole map; org admin boolean; Spatie dormant | One catalog, one authorization service, complete route coverage | Fragmented; route gaps | Critical |
| User administration backend | Routes to missing methods | Controller/requests/services/policies | Missing | Critical |
| User administration frontend | In-memory mock | Server-backed screens | Missing | Critical |
| Organization/user UX | Companies only | Org overview, profile, members, invites, roles, companies, assignments | Missing | High |
| Auditability | Lifecycle/backup only | Membership, role, invitation, ownership, suspension events | Missing | High |
| Operational data isolation | No `company_id` outside foundation | Company-scoped operational records | Missing; expected before true multi-company | High |
| Registration/onboarding | Broken public registration, no page, no invite | Invitation-only onboarding or controlled registration | Broken/unsafe | Critical |
| Permission naming | camelCase company map vs snake_case Spatie | One `resource.action` convention | Inconsistent | Medium |
| Test coverage | Foundation/company/context tests | Membership, invitation, ownership, user admin, full route auth matrix | Partial | High |

---

## F. Authorization Recommendation

### F.1 Compare the options

| Criterion | Option A — Custom scoped roles | Option B — Spatie teams | Option C — Hybrid Spatie catalog + scoped assignments |
| --- | --- | --- | --- |
| Security | Strong if every scope resolves through one service; roles are local to membership | Spatie’s single `team_id` cannot natively represent organization, company, and warehouse scopes at once; custom resolver required anyway | Strong if assignments are scoped and catalog is read-only |
| Maintainability | Simple; already partially implemented; permission map must be centralized | High complexity; Spatie cache/team semantics and custom scope resolver | Medium-high; two abstractions but clean catalog |
| Existing compatibility | Highest; uses existing pivots and tests | Low; enabling teams changes Spatie tables and role resolution | Medium; requires migrating role/permission definitions |
| Database complexity | Low; `organization_user.role`, `company_user.role`, future `warehouse_user.role` | High; add `team_id` to roles/model_has_roles/model_has_permissions and backfill | Medium-high; catalog + scoped assignment tables |
| Migration risk | Low-medium; additive roles/statuses | High; disruptive Spatie migration and global role coexistence | Medium-high; mapping and migration of existing role strings |
| Testing complexity | Low; direct pivot/role matrix tests | High; teams, guards, cache, team switching | Medium-high; catalog + assignment tests |
| Multi-organization | Native | Team resolver must be switched per organization; conflicts with company scope | Native if scoped assignments are separate |
| Company-specific roles | Native | Requires a second team scope or custom resolver | Native |
| Future warehouse roles | Native via `warehouse_user.role` | Another team scope; increasingly awkward | Native |
| Reusability across solutions | High if role catalog is kept business-neutral | Low-medium; heavy coupling to Spatie semantics | High |

### F.2 Recommendation: Option A+ — scoped membership roles with one centralized permission catalog

Choose **Option A**, extended with a centralized permission catalog and authorization service. Do **not** enable Spatie teams.

Reasons:

- The application already stores organization and company roles on membership pivots.
- The current read path correctly requires organization membership for company access.
- The current tests already establish organization/company context boundaries.
- Spatie teams use a single team key; organization, company, and future warehouse scopes are three different dimensions. Enabling teams would not remove the need for a custom scope resolver.
- A hybrid catalog can be adopted later if Invenos needs user-defined custom roles. For M3, it adds migration and mapping risk without solving a current problem.

### F.3 One effective system, not three

To avoid a third authorization system:

1. **Keep `users.role` as platform-only** (`platform_admin` / `user`). Do not use it for organization or company authorization.
2. **Leave Spatie dormant for M3.** Do not enable teams. Do not add new Spatie permission checks. If Spatie is retained, treat it only as an unused package until a later consolidation decision.
3. **Use scoped membership roles**:
   - `organization_user.role`: `owner`, `admin`, `member`.
   - `company_user.role`: `company_admin`, `manager`, `cashier`, and future `accountant`.
   - Future `warehouse_user.role`: `warehouse_supervisor`, `warehouse_operator`, etc.
4. **Centralize permission mapping** in one code-level catalog/service, not inside controllers or frontend components.
5. **Resolve checks through one service**:
   ```php
   $authorization->allows($user, 'organization.members.invite');
   $authorization->allows($user, 'company.members.manage');
   ```
   The service resolves the active organization/company/warehouse context and role, then checks the catalog. Policies and middleware call the service; they do not invent role logic.
6. **Remove company `settings.access` from role maps.** Platform settings stay behind the platform gate. Company settings, if added, use `company.settings.view/update`.

### F.4 Organization vs company role assignments

| Scope | Assignment | Example | Authority |
| --- | --- | --- | --- |
| Platform | `users.role` / platform gate | Platform administrator | Global settings, utilities, organization provisioning, recovery |
| Organization | `organization_user.role` | Owner, Organization Admin, Member | Organization profile, members, invitations, organization roles, companies, organization settings |
| Company | `company_user.role` | Company Admin, Manager, Cashier, Accountant | Company settings, company members, products, inventory, sales, purchases, expenses, reports |
| Warehouse (future) | `warehouse_user.role` | Warehouse Supervisor, Warehouse Operator | Warehouse stock, transfers, warehouse membership |

The same user can be an organization owner in one organization, a company manager in another, and a cashier in a third. Roles are assignments, not permanent user classifications.

---

## G. User & Membership Lifecycle

### G.1 Account lifecycle

Recommended states:

```text
Invited (no account yet, or existing account invited)
  -> Active
  -> Suspended (cannot authenticate; history retained)
  -> Deactivated (soft deleted; history retained)
```

Rules:

- `active` remains the authentication gate for compatibility.
- Add explicit suspension/deactivation timestamps or a status field; do not overload `active` for every lifecycle meaning.
- Suspension and deactivation must invalidate active sessions or force revalidation on the next request.
- Soft delete preserves sales, purchases, audit, and membership history.
- Update `last_login` on successful authentication.
- Email verification should either be enforced by implementing `MustVerifyEmail` or removed from the onboarding path; do not leave dead verification routes.

### G.2 Organization membership lifecycle

Recommended states:

```text
Invited -> Active -> Suspended -> Revoked
```

Recommended fields on `organization_user`:

- `role`: `owner` / `admin` / `member`.
- `status`: `active` / `suspended` / `revoked`.
- `invited_at`, `joined_at`, `suspended_at`, `revoked_at`.
- Existing unique `(organization_id, user_id)` remains.
- Status is not part of the unique key; one row per user per organization, with history via timestamps/audit.

Rules:

- Organization membership is required for organization access.
- Organization membership does **not** grant company access.
- Organization admin/owner roles can manage organization structure.
- A member can view their organization membership but cannot administer it.
- Removing the last owner or last admin must be blocked.
- Revocation must invalidate organization and company contexts on the next request.

### G.3 Company membership lifecycle

Recommended states:

```text
Invited -> Active -> Suspended -> Revoked
```

Recommended fields on `company_user`:

- `role`: `company_admin` / `manager` / `cashier` / `accountant` (future).
- `status`: `active` / `suspended` / `revoked`.
- `invited_at`, `joined_at`, `suspended_at`, `revoked_at`.
- Existing unique `(company_id, user_id)` remains.

Rules:

- Company membership requires an active organization membership at the service layer.
- A company membership cannot exist without organization membership; enforce this in the membership service and backfill any existing violations.
- Company membership does not grant organization administration.
- Company admin/manager roles do not automatically grant organization roles.
- Revoking organization membership must make all company memberships inaccessible; a service should explicitly suspend/revoke them or the resolver must continue to require both memberships.
- Company deactivation and membership suspension must be distinguished.

### G.4 Invitation lifecycle

Recommended states:

```text
Created -> Sent -> Accepted
           \-> Expired
           \-> Revoked
```

Recommended `invitations` table:

- `id`
- `organization_id`
- `company_id` nullable (company access can be optional at invitation time)
- `email`
- `role_scope` (`organization` or `company`) or two nullable role fields
- `role`
- `token_hash` (never store the raw token)
- `invited_by_user_id`
- `expires_at`
- `accepted_at` nullable
- `revoked_at` nullable
- `created_at`, `updated_at`

Rules:

- Invitations are organization-scoped.
- An organization can invite a user without granting company access.
- Company access can be granted during invitation or later through company access administration.
- Tokens must be random, hashed at rest, single-use, expiring, and rate-limited.
- Acceptance must be atomic: create/link user, verify email, create organization membership, optionally create company membership, mark invitation accepted.
- Existing users can accept an invitation to join an additional organization.
- Expired/revoked invitations cannot be accepted.
- Public self-registration should be disabled or converted to an invitation-only flow.

### G.5 Organization ownership and administrative recovery

Recommended owner model:

- **Use a scoped role: `organization_user.role = owner`.**
- An organization may have one or more owners; if the product requires exactly one, enforce one owner in the service.
- The last owner cannot be removed, demoted, suspended, or deleted.
- Ownership transfer is an explicit service operation that changes the owner role atomically.
- Organization admins are separate from owners; admins can manage members/companies/settings but cannot remove the last owner or transfer ownership.
- Platform recovery: a `platform.organization.recover` operation can restore an owner for a locked organization. This is platform-level, not an organization role.
- Do not add a duplicate `organizations.owner_user_id` unless there is a strong reason; a scoped owner role avoids two sources of truth.
- Backfill: choose the lowest-id existing organization admin as owner per organization; leave remaining admins as `admin`.

### G.6 Multi-organization support

Current support is real but incomplete:

- Users can belong to multiple organizations.
- Organization context supports session selection and explicit selection when multiple organizations are accessible.
- Organization switching only exposes organizations where the user is an organization admin.
- Company access remains organization-membership-gated.
- Inertia shares accessible organizations with roles.

Gaps:

- No durable organization preference.
- No organization member portal for non-admin members.
- No organization creation UI.
- No organization profile/status management.
- Organization switching is admin-only; a multi-organization member cannot select an organization for a non-admin organization view.
- Operational data is not organization/company scoped, so multi-organization access is contextual, not data-isolated.

---

## H. Permission Catalog

### H.1 Naming convention

Use lowercase dot notation with snake_case actions:

```text
resource.action
resource.subresource.action
```

Examples:

- `organization.members.invite`
- `organization.companies.create`
- `company.members.manage`
- `inventory.adjust_stock`
- `sales.process_return`
- `reports.export`

This replaces the current mixture of camelCase (`adjustStock`, `processReturn`) and snake_case Spatie names (`inventory.adjust_stock`, `sales.process_return`).

### H.2 Organization permission catalog

Minimum foundation permissions:

| Permission | Purpose | Minimum role |
| --- | --- | --- |
| `organization.view` | View organization profile | Member |
| `organization.update` | Update organization profile | Admin |
| `organization.members.view` | List organization members | Admin |
| `organization.members.invite` | Create/send invitations | Admin |
| `organization.members.manage` | Change roles, suspend, revoke | Admin |
| `organization.roles.manage` | Manage organization role assignments | Owner/Admin |
| `organization.companies.view` | List companies | Admin |
| `organization.companies.create` | Create companies | Admin |
| `organization.companies.update` | Update companies | Admin |
| `organization.companies.deactivate` | Deactivate companies | Admin |
| `organization.companies.members.manage` | Assign/revoke company access | Admin |
| `organization.settings.view` | View organization settings | Admin |
| `organization.settings.update` | Update organization settings | Admin |
| `organization.audit.view` | View organization audit events | Admin |
| `organization.ownership.transfer` | Transfer owner role | Owner |

### H.3 Company permission catalog

Existing operational permissions should be normalized and preserved:

| Group | Permissions |
| --- | --- |
| Company | `company.view`, `company.settings.view`, `company.settings.update`, `company.members.view`, `company.members.manage` |
| Products | `products.view`, `products.create`, `products.edit`, `products.delete` |
| Inventory | `inventory.view`, `inventory.adjust_stock` |
| Purchases | `purchases.view`, `purchases.create`, `purchases.edit`, `purchases.delete` |
| Sales | `sales.view`, `sales.create`, `sales.edit`, `sales.delete`, `sales.process_return`, `sales.apply_discount`, `sales.override_price`, `sales.print_invoice` |
| Customers | `customers.view`, `customers.create`, `customers.edit`, `customers.delete` |
| Suppliers | `suppliers.view`, `suppliers.create`, `suppliers.edit`, `suppliers.delete` |
| Expenses | `expenses.view`, `expenses.create`, `expenses.edit`, `expenses.delete` |
| Reports | `reports.view`, `reports.print`, `reports.export` |

Notes:

- `company.settings.*` is new and should only be added when company settings exist.
- Do not put platform `settings.access` or `utilities.access` in company roles.
- Lifecycle operations (`lifecycle.delete-*`, etc.) remain platform/lifecycle gates until a deliberate delegated-lifecycle policy is approved.
- Company membership administration may be allowed for company admins via `company.members.manage`; organization admins use `organization.companies.members.manage`. The service must decide which scope applies.

### H.4 Warehouse permission catalog (future only)

Do not implement in M3. When warehouses exist:

- `warehouse.view`
- `warehouse.members.view`
- `warehouse.members.manage`
- `warehouse.stock.view`
- `warehouse.stock.manage`
- `warehouse.transfers.view`
- `warehouse.transfers.manage`

Use the same scoped role pattern (`warehouse_user.role`) rather than a separate permission framework.

### H.5 Platform permissions

Keep platform administration outside organization/company catalogs:

- `platform.settings.manage`
- `platform.utilities.manage`
- `platform.organizations.provision`
- `platform.organizations.recover`

These map to the existing platform-admin gate. They are not organization roles.

### H.6 Current role matrix versus recommended matrix

Current company roles:

| Role | Current state |
| --- | --- |
| `company_admin` (`admin`) | Broad operational access; no platform settings; no lifecycle permanent delete |
| `manager` | Operational create/edit; no delete; reports |
| `cashier` | Sales create, limited view; no purchases create, no stock adjustment, no report export |

Recommended additions:

- `accountant` — reports, financial views, reconciliation; no POS or stock mutation.
- `warehouse_supervisor` — future warehouse-only role.
- `tailor`/production roles — future business-module roles, defined through the catalog, not hardcoded user types.

Organization roles:

| Role | Recommended authority |
| --- | --- |
| `owner` | All organization permissions, ownership transfer, recovery-sensitive operations |
| `admin` | Organization profile, members, invitations, roles, companies, settings, audit; cannot remove last owner |
| `member` | Organization view and self-membership; no administration |

---

## I. Security Findings

### I.1 Prioritized findings

| ID | Severity | Finding | Evidence | Impact | Recommendation |
| --- | --- | --- | --- | --- | --- |
| C1 | Critical | User administration endpoints do not exist | `routes/web.php` routes `/settings/users` and `/settings/permissions` to `SettingsController@users`, `storeUser`, `updateUser`, `permissions`, `updateUserPermissions`; `SettingsController` has only `index`, `edit`, `update` | `/settings/users` fails; no server-side user administration exists | Implement a real user administration controller/service with authorization and audit |
| C2 | Critical | User administration UI is a client-only mock | `resources/js/Pages/settings/UsersList.tsx`, `UserForm.tsx`, `Permissions.tsx` import `@/data/users`; `data/users.ts` is in-memory and contains mock passwords | Role/permission changes do not affect the server; misleading and unsafe | Replace mock with server-backed Inertia pages; delete mock store |
| C3 | Critical | Public registration is broken and uncontrolled | `RegisteredUserController` omits required `username`; `Auth/Register.tsx` is absent; registration is guest-only | Registration fails, or if fixed naively, creates active unaffiliated users | Make onboarding invitation-only or fully implement safe registration with membership |
| C4 | Critical | No organization membership administration or last-admin/owner guard | `organization_user` has only `role`; no org member routes/controllers; no last-owner check; organization admins assigned only by migration/tests | Organization can become unmanageable; no safe delegation | Add org member service, owner/admin/member roles, last-owner guard, platform recovery |
| C5 | Critical | Several operational routes lack permission middleware | `/returns/*`, `/payments/*`, `/contacts/*`, `/clinic/*` have no `company.permission`; returns/payments/clinic actions are reachable by any company member | Company roles can be bypassed by direct requests; frontend hiding is not security | Add action-specific permission middleware or policies to every route |
| C6 | Critical | No invitations; company membership silently creates organization membership | `CompanyManagementController::syncMembers` attaches selected users to `organization_user` as `member` | No consent, expiry, or revocation; arbitrary existing users can be added to an organization | Add invitation lifecycle and require acceptance before organization membership |
| H1 | High | No organization ownership or recovery model | `organizations` has no owner; `OrganizationRole` has admin/member only | Ownerless/locked organizations cannot be recovered safely | Add `owner` role and last-owner guard; platform recovery operation |
| H2 | High | Membership status/lifecycle absent | `organization_user` and `company_user` have no status/timestamps | Cannot suspend access without deleting membership; no audit trail | Add active/suspended/revoked status and timestamps |
| H3 | High | Authorization is fragmented | `users.role`, Spatie `HasRoles` with 35 unused permissions, org role, company role | Conflicting sources of truth; privilege drift | Retain platform role only; make scoped roles the single effective system; leave Spatie dormant |
| H4 | High | Organization profile/status/settings management absent | `organizations` only has name/code/status; no routes; `settings` is global | Cannot administer organization identity or preferences | Add organization profile/status/settings APIs and UI |
| H5 | High | Membership/role/invitation changes are not audited | `AuditService` logs only lifecycle; `audit_logs` has no org/company columns | No forensic trail for access changes | Add audit events for membership, role, invitation, suspension, ownership |
| H6 | High | Company membership DB invariant not enforced | `company_user` has no FK to `organization_user`; `MembershipTest` asserts independence | Direct writes can create company-only membership | Enforce in membership service/transactions; validate/backfill existing rows |
| H7 | High | Settings are global | `SettingService::get()` uses `Setting::first()` and cache key `app_settings` | All companies/organizations share settings | Add organization/company scoped settings storage and cache keys |
| H8 | High | Organization admin cannot manage company membership through a company-scoped role | Company membership routes are `organization.admin` only | Company admins cannot delegate access within their company | Define `company.members.manage` and a clear org-vs-company administration policy |
| H9 | High | Multi-organization member experience is incomplete | Organization switching only for admins; session-only selection | Members cannot select/view non-admin organizations | Add member organization selector and durable preference |
| H10 | High | Mock credentials are bundled into frontend | `resources/js/data/users.ts` contains `password: 'admin'` and `'1234'` | Confusing and unsafe client bundle; may encourage credential reuse | Remove mock store from production bundle |
| H11 | High | `last_login` is not updated; session invalidation is incomplete | `LoginRequest` does not update `last_login`; membership changes rely on next-request context | Weak account activity visibility; stale sessions | Update `last_login`; explicitly invalidate sessions on suspension/role revocation |
| H12 | High | Email verification is not enforced | `User` does not implement `MustVerifyEmail`; verification routes exist | Verification UI is dead; onboarding state unclear | Enforce verification or remove the flow |
| M1 | Medium | Organization role model is too coarse | `OrganizationRole` only admin/member; no permission map | Cannot express owner, auditor, or limited org admin | Add owner/admin/member and org permission catalog |
| M2 | Medium | Company role model is hardcoded and limited | `CompanyRole` enum admin/manager/cashier | Future accountant/warehouse/tailor roles require code changes | Move role/permission definitions into centralized catalog; allow future roles |
| M3 | Medium | Permission naming is inconsistent | CompanyRole camelCase; Spatie snake_case | Mapping errors and duplicate concepts | Standardize `resource.action` snake_case |
| M4 | Medium | Role/status values lack DB constraints | Pivot roles are strings; no check constraints | Arbitrary values can be written | Validate in services; consider check constraints where safe |
| M5 | Medium | User factory is stale | `UserFactory` omits required `username` | Many Auth/Profile tests fail; test data drift | Add `username`, `role`, `active`, organization/company helpers |
| M6 | Medium | `BusinessContext` is dead code | `app/Services/BusinessContext.php` hardcodes `id='1'` | Misleading architecture; ADR-006 inaccurate | Remove or replace with scoped contexts in a later cleanup |
| M7 | Medium | Organization creation has no application path | No organization controller/route; only migration/test creation | Cannot provision new organizations through the app | Add platform organization provisioning |
| L1 | Low | `DEFAULT`/`MAIN` are migration identifiers | Backfill migration uses them | Could be mistaken for permanent business codes | Keep them migration-only; do not use in application logic |
| L2 | Low | No organization contact/profile fields | `organizations` has name/code/status | Limited organization identity | Add profile fields with organization settings |
| L3 | Low | No explicit membership session invalidation | Context revalidates per request | Access is corrected on next request, but session remains authenticated | Consider session versioning or explicit invalidation |

### I.2 Security assessment against the requested scenarios

| Scenario | Current result |
| --- | --- |
| Inactive user login | Blocked by `active = 1` in `LoginRequest`. |
| Suspended user login | No distinct suspended state; `active=false` is the only block. |
| Deactivated user login | Soft-deleted users are excluded by Eloquent; no dedicated deactivation state. |
| Session persistence after suspension | `ResolveCompanyContext` logs out inactive users on the next request; no proactive session invalidation. |
| Password reset | Standard Laravel flow; no organization/status-specific checks. |
| Account recovery | No organization ownership recovery; platform admin path not implemented. |
| Forged organization IDs | Organization switch validates admin organizations; organization context requires membership. |
| Unauthorized organization administration | `organization.admin` middleware checks `organization_user.role = admin`. |
| Organization membership revoked during session | Context is recalculated per request; organization access is lost. |
| Inactive organization | Resolver excludes inactive organizations. |
| Soft-deleted organization | Soft delete scope excludes organizations; contexts clear. |
| Context leakage between users | Scoped bindings and middleware; tests cover context isolation. |
| Forged company IDs | Company switch uses accessible companies; company management scopes by organization. |
| Unauthorized company switching | Membership and status validation; tests cover foreign/inactive/no-org cases. |
| Revoked company membership | Company resolver drops access; session ID cleared. |
| Inactive company | Resolver excludes inactive companies. |
| Company membership without organization membership | Resolver requires both; DB does not enforce. |
| Organization administrator accessing unauthorized company operations | Organization admin without company membership is redirected to no-company; company operations require company membership. |
| Unauthorized invitation creation | No invitation feature exists. |
| Unauthorized role assignment | No organization role assignment API; company membership sync is organization-admin-only. |
| Privilege escalation / self-promotion | No org role API; company admin cannot grant org admin. Future endpoints must enforce last-owner/role rules. |
| Removal of last organization administrator | No org member management, therefore no guard; this is a critical gap when added. |
| Unauthorized account suspension | No account suspension endpoint. |
| Unauthorized membership modification | Company membership sync is org-admin-only; no org membership modification endpoint. |
| Mock permission enforcement | Server permissions exist for company modules, but user admin UI is mock. Some routes lack middleware. |
| Hidden buttons without backend protection | Yes: returns/payments/contacts/clinic and several action routes. |
| Inertia prop manipulation | Props are server-generated; frontend cannot grant backend access. However, missing route checks mean hidden UI is the only control in some areas. |
| Stale permissions | Context re-resolves per request; Inertia props refresh on navigation. No durable cache issue observed. |
| Cached context leakage | Scoped container bindings; tests cover isolation. |

---

## J. Implementation Roadmap

Recommended sequence:

### M3-0 — Foundation truth and cleanup (prerequisite)

- Implement or temporarily remove broken `/settings/users` and `/settings/permissions` routes.
- Replace `resources/js/data/users.ts` mock with server-backed user administration.
- Decide onboarding policy: invitation-only or controlled registration.
- Fix or remove public registration; add `username` and organization/company onboarding.
- Fix `UserFactory` to include `username`, `role`, `active`.
- Establish a single permission catalog and route authorization matrix.
- Add missing route-level permission middleware/policies for returns, payments, contacts, clinic, and action-specific operations.
- Add audit events for membership/role changes.
- Establish pre-existing test baseline separately from new tests.

### M3-A — Organization administration foundation

- Organization profile fields and management.
- Organization status management (active/inactive/suspended).
- Organization creation/provisioning through platform administration.
- Organization settings storage (separate from global settings).
- Organization admin authorization using the permission catalog.
- Organization audit view.

### M3-B — Organization membership lifecycle

- Add `status`, `invited_at`, `joined_at`, `suspended_at`, `revoked_at` to `organization_user`.
- Expand organization roles to `owner`, `admin`, `member`.
- Build organization member list, role assignment, suspension, and revocation.
- Enforce last-owner and last-admin guards.
- Add ownership transfer and platform recovery.
- Backfill existing organizations with an owner.

### M3-C — Invitations and onboarding

- Add `invitations` table with hashed tokens, expiry, revocation, and optional company preassignment.
- Build invitation create/send/accept/expire/revoke flows.
- Accept existing users into additional organizations.
- Atomically create organization membership and optional company membership on acceptance.
- Disable uncontrolled public registration or route it through invitations.
- Add email delivery, rate limiting, and tests.

### M3-D — Scoped authorization foundation

- Implement central `AuthorizationService` and permission catalog.
- Map organization and company roles to permissions.
- Replace hardcoded `CompanyRole` checks with catalog-driven checks.
- Add policies/middleware for all scoped routes.
- Keep `users.role` platform-only; do not enable Spatie teams.
- Add authorization matrix tests.

### M3-E — Company access administration

- Build organization-member picker for company assignment.
- Require active organization membership before company membership.
- Add company roles (including future accountant role).
- Add company membership suspend/revoke.
- Add company access overview per organization member.
- Enforce cross-organization and cross-company boundaries.

### M3-F — Organization/user administration UI

- Organization overview/profile.
- Organization members list with search/status filters.
- Invitations.
- Organization roles and permissions.
- Companies and company assignments.
- User profile, organization roles, company assignments, revocation, account suspension.
- Replace all mock user administration screens with Inertia/server data.
- Keep frontend visibility non-authoritative.

### M3-G — Security and regression

- Complete route authorization coverage.
- Fix record-level IDOR on show/print/pdf/download endpoints.
- Add membership lifecycle and invitation security tests.
- Verify context isolation, session invalidation, inactive/soft-deleted behavior.
- Run foundation, company, organization, authorization, and full regression suites.
- Document pre-existing failures separately.

**Dependency note:** M3-0 should precede M3-B/M3-C/M3-D because user admin, permission catalog, route coverage, and onboarding policy determine how membership and invitations are exposed. M3-A can proceed in parallel with M3-0 only if it stays read-only or uses the final catalog.

---

## K. Migration Risks

| Change | Risk | Mitigation |
| --- | --- | --- |
| Add `status`/timestamps to `organization_user` | Existing rows need defaults; unique keys must remain unchanged | Backfill `active`, nullable timestamps, additive migration |
| Add `status`/timestamps to `company_user` | Existing company-only memberships may violate org-membership invariant | Audit/backfill; service-level invariant; do not add a brittle FK to a pivot |
| Add `owner` organization role | Existing admin rows need an owner; multiple admins may exist | Backfill one owner per organization, leave others admin; enforce last-owner guard |
| Add `invitations` table | New table; token/email uniqueness and expiry semantics | Use hashed tokens, indexes, no raw tokens; rate-limit acceptance |
| Add organization/company settings | Global `settings` cache and one-row assumption | Use new scoped tables or explicit scope columns; version cache keys; migrate defaults |
| Expand `users.role` enum | MySQL enum migration and existing gates | Prefer keeping `users.role` platform-only; do not use it for scoped roles |
| Enable Spatie teams | Adds team key columns and changes role resolution; conflicts with company scope | Do not enable teams in M3; keep Spatie dormant |
| Add audit organization/company columns | Existing logs lack scope | Nullable columns; backfill where possible; new events carry scope |
| Add operational `company_id` | Large data migration and query changes | Defer to a dedicated M4; do not mix with M3 |
| Invalidate sessions on membership change | Database sessions remain; user experience and security tradeoff | Add session version/generation or explicit logout; test |
| Role naming changes | Existing camelCase permissions in frontend/company map | Add compatibility mapping during transition; update all clients/tests |
| Fix registration/factory | Existing failures and tests depend on stale assumptions | Fix factory first; add username and membership helpers; update tests deliberately |

---

## L. Testing Strategy

### L.1 Unit tests

- Permission catalog definitions and naming.
- Organization/company role-to-permission matrices.
- Owner/last-owner guard.
- Invitation token generation, hashing, expiry, single-use.
- Organization/company resolvers with inactive, soft-deleted, suspended, and revoked memberships.
- Authorization service scope resolution.

### L.2 Feature tests — organization administration

- Organization admin can view/update profile.
- Organization admin can create/update/deactivate companies.
- Organization admin can list/invite/suspend/revoke members.
- Organization member cannot administer structure.
- Company admin cannot administer organization structure.
- Last owner/admin cannot be removed.
- Organization admin without company membership retains access.
- Organization admin without active company retains access.
- Organization admin with revoked company membership retains access.
- Inactive/soft-deleted organization is inaccessible.
- Cross-organization company/member IDs are rejected.

### L.3 Feature tests — invitations and onboarding

- Create invitation as authorized admin.
- Unauthorized user cannot create invitation.
- Invitation expires and cannot be accepted.
- Revoked invitation cannot be accepted.
- Token cannot be reused.
- Existing user can join an additional organization.
- New user acceptance creates account, organization membership, and optional company membership atomically.
- Duplicate membership is prevented.
- Invitation email/role/company scope is correct.
- Public registration is disabled or safely controlled.

### L.4 Feature tests — company access administration

- Organization admin can assign an organization member to a company.
- Organization admin cannot assign a user outside the organization without an invitation.
- Company role assignment is validated.
- Revoking company access removes switchability and company context.
- Suspended company membership denies access.
- Organization membership revocation removes all company access.
- Company admin permissions (if enabled) cannot cross companies.

### L.5 Feature tests — user lifecycle

- Inactive/suspended user cannot log in.
- Active session is invalidated or denied after suspension.
- Soft-deleted user cannot log in; history remains.
- Last login is updated.
- Password reset works for eligible users and respects account status.
- Email verification is enforced or removed consistently.
- Role/membership changes take effect on the next request.

### L.6 Security/authorization tests

- Every route has the expected permission middleware/policy.
- Cashier cannot access returns, payments, contacts administration, clinic administration, stock adjustment, purchase creation, report export, or destructive actions unless explicitly permitted.
- Forged company/organization IDs are rejected.
- Cross-organization and cross-company record IDs return 404/403, not data.
- Show/print/pdf/download routes verify record ownership/company scope.
- No self-promotion, last-owner removal, or unauthorized invitation.
- Frontend prop manipulation cannot grant backend access.
- Inertia props do not leak inaccessible organizations/companies or sensitive membership data.

### L.7 Regression

- Run organization, company, foundation, settings, and security suites.
- Run the full suite and compare against the known baseline.
- Current baseline: targeted foundation/company/settings **102 passed**; last full suite **240 passed / 28 failed**, all 28 pre-existing.
- Do not attribute the pre-existing `UserFactory`, Auth/Profile, Architecture, Branding, report-shape, cascade, or stock failures to M3.

---

## M. Final Recommendations

### M.1 Required approvals before implementation

1. **Authorization:** Approve Option A+ — scoped membership roles plus one centralized permission catalog. Keep `users.role` platform-only. Do not enable Spatie teams. Leave Spatie dormant or remove it later.
2. **Ownership:** Approve `organization_user.role = owner/admin/member`, with a last-owner guard and platform recovery. Do not add a duplicate owner column.
3. **Membership lifecycle:** Approve active/suspended/revoked status and timestamps on organization and company memberships.
4. **Invitations:** Approve organization-scoped invitations with hashed tokens, expiry, single use, optional company preassignment, and atomic acceptance.
5. **Onboarding:** Approve invitation-only onboarding or a fully controlled registration flow. Public self-registration should not remain as-is.
6. **Permission catalog:** Approve `resource.action` snake_case naming and the organization/company catalogs in section H.
7. **User administration:** Approve a real server-backed user administration controller and removal of `resources/js/data/users.ts`.
8. **Settings:** Approve the storage model for organization and company settings before building UI.
9. **Audit:** Approve audit events for membership, role, invitation, suspension, and ownership changes.
10. **Scope:** Confirm M3 does not add operational `company_id` columns, global company scopes, warehouse operations, or business-specific modules.

### M.2 Administration UX recommendation

Build only the foundation-level administration UI:

- **Organization**
  - Overview/profile
  - Members
  - Invitations
  - Roles and permissions
  - Companies
  - Company membership assignment
  - Organization settings
  - Future warehouses placeholder only

- **Users**
  - Member list with search and status filters
  - Invite user
  - User profile
  - Organization roles
  - Company assignments
  - Revoke membership
  - Suspend account

- **Company access**
  - View company members
  - Assign existing organization members
  - Grant company roles
  - Revoke/suspend access
  - View a user’s access across companies

Do not redesign the entire ERP navigation. Put organization administration in the existing Organization area; keep company switching in the company selector; keep company settings company-specific.

### M.3 Future compatibility

The scoped-role model supports future Invenos solutions without hardcoding user types:

- Clothing/retail: company manager, cashier, accountant.
- Clinics: clinic manager, receptionist, practitioner (company roles).
- Distributors: sales manager, warehouse supervisor, accountant.
- Manufacturing: production manager, warehouse operator (future warehouse/production scopes).
- Tailoring: tailor, cutter, quality checker (business-module roles).
- Multi-branch: company per branch, organization-level consolidated access.

Roles must remain assignments, not permanent user classifications. Business-specific roles should be added to the catalog and scoped membership tables, not to `users.role`.

### M.4 No code modified

This audit was read-only. No application code, schema, migration, route, configuration, frontend component, or test was changed. Only this audit document was created.

### M.5 Audit reference

Document: `docs/architecture/m3-organization-multi-user-audit.md`
