# Invenos M3-0 — Authorization Foundation

**Status:** Implemented  
**Scope:** Central authorization service, scoped permission catalog, route protection, user-admin mock removal, registration/onboarding cleanup, and authentication baseline fixes.  
**Related audit:** `docs/architecture/m3-organization-multi-user-audit.md`  
**Route matrix:** `docs/architecture/authorization-matrix.md`

---

## 1. Final Authorization Architecture

Invenos now has one effective authorization path for business permissions:

```text
Platform administrator
    users.role = admin
    -> platform permissions only

Organization member
    organization_user.role = owner / admin / member
    -> organization permissions

Company member
    company_user.role = admin / manager / cashier
    -> company permissions
```

### 1.1 Platform authorization

`users.role` is treated as a **platform-level** classification only.

It is used for:

- Platform settings (`settings.access`)
- Utilities (`utilities.access`)
- Lifecycle operations (`lifecycle.*`)
- Future platform organization provisioning/recovery

It is **not** used to authorize organization or company membership.

Platform administrators do not automatically bypass company permissions. A platform administrator with a cashier company role receives cashier-level company permissions on the backend and in the server-derived frontend permission props.

### 1.2 Organization authorization

Organization permissions come from `organization_user.role`.

Current roles:

- `owner`
- `admin`
- `member`

Owner has the full organization permission catalog, including `organization.ownership.transfer`. Admin has the full catalog except ownership transfer. Member has no organization administration permissions and is blocked by the outer `organization.admin` gate.

Organization routes enforce granular `organization.permission:*` middleware for each action. Organization roles do not grant company access. An organization administrator without company membership cannot access company operations.

### 1.3 Company authorization

Company permissions come from `company_user.role`.

Existing roles remain compatible:

- `admin`
- `manager`
- `cashier`

Company roles do not grant organization administration. A company administrator is not an organization administrator unless the organization membership role says so.

### 1.4 Spatie decision

Spatie Laravel Permission remains installed but dormant for this milestone.

- `teams` remains `false`.
- No new Spatie permission checks were added.
- No Spatie role model is used for organization/company authorization.
- The existing `admin` role and seeded permissions remain untouched for compatibility.
- Do not introduce a second effective authorization path. The scoped membership roles plus the central permission map are authoritative.

---

## 2. Central Authorization Components

| Component | Location | Purpose |
| --- | --- | --- |
| `PermissionCatalog` | `app/Domains/Authorization/PermissionCatalog.php` | Canonical permission names, platform/organization/company catalogs, legacy module/action conversion. |
| `OrganizationRolePermissionMap` | `app/Domains/Authorization/OrganizationRolePermissionMap.php` | Maps organization roles to organization permissions. |
| `CompanyRolePermissionMap` | `app/Domains/Authorization/CompanyRolePermissionMap.php` | Maps company roles to canonical company permissions and derives the legacy nested Inertia map. |
| `AuthorizationService` | `app/Domains/Authorization/AuthorizationService.php` | Resolves platform, organization, company, and current-context authorization checks. |
| `EnsureCompanyPermission` | `app/Http/Middleware/EnsureCompanyPermission.php` | Converts route module/action declarations to canonical permissions and calls the service. |
| `EnsureOrganizationAdmin` | `app/Http/Middleware/EnsureOrganizationAdmin.php` | Requires the current organization `organization.admin` permission as the outer gate. |
| `EnsureOrganizationPermission` | `app/Http/Middleware/EnsureOrganizationPermission.php` | Enforces a specific organization permission for an action. |
| Platform gates | `app/Providers/AppServiceProvider.php` | Use `AuthorizationService::platformAllows()` for settings, utilities, and lifecycle. |

`CompanyRole::permissions()` and `CompanyRole::can()` now delegate to `CompanyRolePermissionMap`; the previous hardcoded permission arrays were removed.

`OrganizationRole::permissions()` and `OrganizationRole::can()` delegate to `OrganizationRolePermissionMap`. `OrganizationContext` exposes `permissions()` and `can()`.

---

## 3. Permission Naming and Compatibility

Canonical names use:

```text
resource.action
```

Actions are snake_case:

- `inventory.adjust_stock`
- `sales.print_invoice`
- `reports.export`
- `returns.manage`
- `clinic.view`
- `organization.members.manage`

Existing route middleware still declares the legacy module/action pair:

```php
->middleware('company.permission:inventory,adjustStock')
```

`PermissionCatalog::companyPermission()` converts this to `inventory.adjust_stock`.

The existing frontend `permissions` prop remains a nested legacy map for compatibility:

```text
permissions.inventory.adjustStock
permissions.returns.manage
permissions.reports.export
```

`CompanyRolePermissionMap::legacyMap()` derives that nested map from the canonical permission set. Existing consumers do not need to change immediately.

New canonical groups were added for:

- `returns.view`, `returns.manage`
- `payments.view`, `payments.create`, `payments.delete`
- `contacts.view`, `contacts.create`, `contacts.edit`, `contacts.delete`
- `clinic.view`, `clinic.manage`
- `purchases.print`

Company roles were extended accordingly:

| Capability | Admin | Manager | Cashier |
| --- | --- | --- | --- |
| Returns | yes | yes | no |
| Payments view/create | yes | yes | yes |
| Payments delete | yes | no | no |
| Contacts view | yes | yes | yes |
| Contacts create/edit | yes | yes | no |
| Contacts delete | yes | no | no |
| Clinic view/manage | yes | yes | no |
| Purchase print | yes | yes | no |

---

## 4. Platform vs Organization vs Company Boundaries

| Concern | Authority | Must not grant |
| --- | --- | --- |
| Platform settings/utilities/lifecycle | `users.role = admin` + platform permission catalog | Organization or company administration |
| Organization administration | `organization_user.role` + organization permission map | Company operational access |
| Company operations | `company_user.role` + company permission map | Organization administration |
| Company switching | Authentication + company/organization membership validation | New roles or membership |
| Organization switching | Authentication + organization admin membership | Company access |

The service explicitly checks:

- Company access requires an active organization, active company, organization membership, and company membership.
- Organization access requires an active organization and organization membership role.
- Platform access requires a platform administrator and a platform permission.
- Current-context helpers resolve the active `OrganizationContext` / `CompanyContext`.

---

## 5. Middleware and Policy Strategy

- **Company routes:** `auth` + `company.required` + action-specific `company.permission:*`.
- **Organization routes:** `auth` + `organization.required` + `organization.admin` + action-specific `organization.permission:*`.
- **Platform routes:** `auth` + `can:settings.access` or `can:utilities.access`.
- **Lifecycle routes:** controller authorization via `lifecycle.*` gates, still platform-only.
- **Frontend:** `useAuth()` reads server-generated company permissions. It no longer grants company permissions merely because the user is a platform administrator.
- **Frontend visibility is not authorization.** Every sensitive route has a server-side check or a documented M4 limitation.

Sensitive groups now protected:

- Returns: create/store/complete/cancel/reverse and return lists.
- Payments: view/create/delete and payment receipt print.
- Contacts: view/create/edit/delete; broken edit/ledger routes were removed.
- Clinic: view/manage.
- Prescription images: clinic view/manage.
- Inventory adjustments: `inventory.adjust_stock`.
- Product delete/archive: company product permission plus lifecycle gate.
- Purchase/sale delete: company delete permission plus lifecycle gate.
- Sales print/PDF: `sales.print_invoice`.
- Purchase print: `purchases.print`.
- Report exports/share/download: `reports.export`.
- Utilities: platform `utilities.access`.

---

## 6. User Administration Cleanup

The previous user administration pages were client-only mock screens backed by `resources/js/data/users.ts`, including hardcoded mock passwords.

M3-0 removes that misleading behavior:

- Deleted `resources/js/data/users.ts`.
- Deleted `resources/js/Pages/settings/UsersList.tsx`.
- Deleted `resources/js/Pages/settings/UserForm.tsx`.
- Deleted `resources/js/Pages/settings/Permissions.tsx`.
- Added `resources/js/Pages/settings/UsersUnavailable.tsx`.
- Added `UserAdministrationController` with:
  - `GET /settings/users` → clear placeholder page
  - `GET /settings/permissions` → clear placeholder page
  - Mutation routes → HTTP 501 with an explicit message
- Preserved route names so old links fail clearly rather than with missing controller methods.
- No mock credentials remain in the frontend bundle.
- `PermissionGuard` no longer imports the deleted mock type.

This is intentional: user administration is not complete in M3-0. It will return with server-backed organization membership and invitation workflows.

---

## 7. Registration and Onboarding Decision

Public self-registration is disabled for M3-0.

- `GET/POST /register` return **403** with the message: “Registration is invitation-only. Ask an organization administrator to invite you.”
- No user is created.
- `RegisteredUserController` is no longer routed.
- Invitation-only onboarding will be implemented in M3-C.
- Public registration must not create unaffiliated active users or unauthorized organization/company access.

Email verification was removed from the current onboarding path because:

- `User` does not implement `MustVerifyEmail`.
- The verification page/flow was incomplete.
- Registration is disabled.
- Invitation acceptance in M3-C will define the verification/onboarding policy.

Password reset and login behavior were preserved.

`UserFactory` now supplies required fields:

- `username`
- `role`
- `active`
- existing name/email/password fields

`last_login` is updated after successful authentication.

---

## 8. Remaining Limitations

### 8.1 User administration

User administration remains unavailable until M3-B/M3-C/M3-F. The current placeholder is intentional. Do not reintroduce client-only persistence.

### 8.2 Record-level isolation

Operational records are now company-owned and organization-owned, with model scopes, explicit guards, and company-scoped uniqueness. M4 completed record-level tenant isolation.

M3-0 recorded residual IDOR areas for M4 operational company scoping. Those areas are now covered by M4:

- Sales/purchase/product show/print/pdf/download by record ID.
- Contact detail/ledger by contact ID.
- Payment record print by transaction ID.
- Clinic patient/visit/prescription image records.
- Report share/download artifacts.

Current controls verify authentication, company context, scoped action permissions, record company/organization ownership, and cross-company/cross-organization access. See `docs/architecture/authorization-matrix.md` and the M4 architecture documents.

### 8.3 Platform settings and company context

Platform settings and utilities no longer sit inside `company.required`. They use their platform gates and are reachable without an active company. Company operational routes remain inside `company.required`.

### 8.4 Other pre-existing auth UI gaps

Only `Auth/Login.tsx` exists. Password reset, password confirmation, and other auth screens referenced by Laravel’s standard controllers are still incomplete. They are outside M3-0 except for the registration/verification cleanup above.

---

## 9. Tests

Added:

- `tests/Feature/Authorization/AuthorizationServiceTest.php`
- `tests/Feature/Authorization/RouteAuthorizationTest.php`
- `tests/Feature/Settings/UserAdministrationTest.php`
- Authentication factory/last-login/soft-delete tests
- Registration-disabled test
- Email-verification-removed test

Updated:

- `tests/Feature/Auth/AuthenticationTest.php`
- `tests/Feature/Auth/RegistrationTest.php`
- `tests/Feature/Auth/EmailVerificationTest.php`

Verified full-suite result after M3-0:

```text
274 passed, 13 failed
```

Remaining failures are the known pre-existing Architecture, Branding, Dashboard report-shape, Database cascade, ExampleTest, Profile route/UI, Reports shape, and insufficient-stock failures. No new authorization regressions were introduced.

---

## 10. Next Milestone

**M4 planning:** operational company isolation is specified in

- `docs/architecture/m4-0-operational-company-isolation-audit.md`
- `docs/architecture/m4-operational-isolation-matrix.md`

M4-A ownership/migrations are implemented. M4-B through M4-G remain unimplemented; the authorization foundation above provides context and permissions, while M4 adds operational record ownership and query/mutation isolation.

Recommended next milestone: **M4-B — Read/query isolation**, following the completed M4-A ownership/migration layer.

M3-0 intentionally does not implement:

- Organization invitations
- Organization member lifecycle UI
- Ownership transfer
- Company member lifecycle UI
- Operational company scoping
- Warehouse/production/tailoring modules
