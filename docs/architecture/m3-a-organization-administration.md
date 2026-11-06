# Invenos M3-A — Organization Administration Foundation

**Status:** Implemented  
**Related:** `docs/architecture/m3-organization-multi-user-audit.md`, `docs/architecture/m3-authorization-foundation.md`, `docs/architecture/authorization-matrix.md`

---

## 1. Scope Delivered

M3-A adds the first usable organization administration layer:

- Organization profile fields and management.
- Organization status management: `active`, `inactive`, `suspended`.
- Organization-level preferences storage.
- Organization-scoped audit events and audit view.
- Platform-level organization provisioning.
- Organization navigation: Overview, Companies, Audit.
- Platform navigation: Organizations.
- Guard against suspending/deactivating the only administrable organization.

M3-A does **not** implement organization member lifecycle, invitations, ownership transfer, company member lifecycle UI, or operational company scoping.

---

## 2. Schema Changes

### `organizations`

Added:

| Column | Type | Purpose |
| --- | --- | --- |
| `legal_name` | string, nullable | Registered legal name |
| `email` | string, nullable | Organization contact email |
| `phone` | string, nullable | Organization contact phone |
| `address` | text, nullable | Organization address |
| `website` | string, nullable | Organization website |
| `settings` | JSON, nullable | Organization preferences |

`status` enum expanded from:

```text
active, inactive
```

to:

```text
active, inactive, suspended
```

### `audit_logs`

Added:

| Column | Type | Purpose |
| --- | --- | --- |
| `organization_id` | foreign key, nullable, `nullOnDelete` | Scopes administration audit events to an organization |

Existing audit rows remain valid with `organization_id = null`.

### Migrations

- `2026_11_03_000001_add_profile_fields_to_organizations_table.php`
- `2026_11_03_000002_add_suspended_status_to_organizations_table.php`
- `2026_11_03_000003_add_organization_id_to_audit_logs_table.php`

All three were applied to the development database.

---

## 3. Backend Components

### Organization profile/status

`OrganizationController` provides:

- `GET /organization` — overview payload, profile, settings, counts.
- `PUT /organization` — update profile, status, and preferences.

Validation is handled by `UpdateOrganizationRequest`.

### Organization preferences

`OrganizationSettingService` stores organization preferences in `organizations.settings`:

- `currency`
- `timezone`
- `date_format`

Defaults:

```text
PKR / Asia/Karachi / YYYY-MM-DD
```

The service merges partial values and preserves future keys.

### Organization audit

`OrganizationAuditService` writes audit events with `organization_id`.

`OrganizationAuditController` lists only the active organization’s audit events at `GET /organization/audit`.

Events currently logged:

- `organization.created`
- `organization.updated`
- `company.created`
- `company.updated`
- `company.members_updated`

The company events are written by `CompanyManagementController`.

### Platform provisioning

`PlatformOrganizationController` provides:

- `GET /platform/organizations`
- `POST /platform/organizations`

Authorization is the platform permission `platform.organizations.provision`, backed by `AuthorizationService::platformAllows()`.

On creation:

1. Organization is created as active.
2. Creator is attached as an organization administrator.
3. `organization.created` is audited.
4. Active organization session is set.
5. User is redirected to the organization overview.

No company is created automatically. The organization admin creates companies through the existing organization company management page.

---

## 4. Routes

| Method | URI | Name | Authorization |
| --- | --- | --- | --- |
| GET | `/organization` | `organization.index` | `organization.required` + `organization.admin` + `organization.permission:organization.view` |
| PUT | `/organization` | `organization.update` | `organization.required` + `organization.admin` + `organization.permission:organization.update` |
| GET | `/organization/audit` | `organization.audit` | `organization.required` + `organization.admin` + `organization.permission:organization.audit.view` |
| GET | `/organization/members` | `organization.members.index` | `organization.required` + `organization.admin` + `organization.permission:organization.members.view` |
| PUT | `/organization/members/{user}` | `organization.members.update` | `organization.required` + `organization.admin` + `organization.permission:organization.members.manage` |
| POST | `/organization/owner` | `organization.owner.transfer` | `organization.required` + `organization.admin` + `organization.permission:organization.ownership.transfer` |
| GET | `/organization/invitations` | `organization.invitations.index` | `organization.required` + `organization.admin` + `organization.permission:organization.members.view` |
| POST | `/organization/invitations` | `organization.invitations.store` | `organization.required` + `organization.admin` + `organization.permission:organization.members.invite` |
| POST | `/organization/invitations/{invitation}/revoke` | `organization.invitations.revoke` | `organization.required` + `organization.admin` + `organization.permission:organization.members.manage` |
| GET | `/organization/companies` | `organization.companies.index` | `organization.required` + `organization.admin` + `organization.permission:organization.companies.view` |
| POST | `/organization/companies` | `organization.companies.store` | `organization.required` + `organization.admin` + `organization.permission:organization.companies.create` |
| PUT | `/organization/companies/{company}` | `organization.companies.update` | `organization.required` + `organization.admin` + `organization.permission:organization.companies.update` |
| POST | `/organization/companies/{company}/members` | `organization.companies.members` | `organization.required` + `organization.admin` + `organization.permission:organization.companies.members.manage` |
| GET | `/platform/organizations` | `platform.organizations.index` | `can:platform.organizations.provision` |
| POST | `/platform/organizations` | `platform.organizations.store` | `can:platform.organizations.provision` |

Organization routes remain outside `company.required` and work without an active company.

Platform provisioning is outside organization and company context and works for a platform administrator without a company.

---

## 5. Status Behavior

- `active` organizations are resolvable by `OrganizationResolver`.
- `inactive` and `suspended` organizations are excluded from organization context and company access.
- If an organization is suspended/deactivated, its companies become inaccessible through normal context resolution.
- An organization admin cannot suspend/deactivate their only administrable organization.
- If another administrable organization exists, the current organization may be suspended; the active organization session is cleared and the user is redirected to organization selection.

---

## 6. Frontend

### Organization overview

`resources/js/Pages/Organization/Overview.tsx`

- Organization identity: name, code, legal name, status.
- Contact details: email, phone, website, address.
- Preferences: currency, timezone, date format.
- Save action via `PUT /organization`.

### Organization audit

`resources/js/Pages/Organization/AuditLog.tsx`

- Organization-scoped administration events.
- Actor, event, description, entity, IP, timestamp.

### Platform organizations

`resources/js/Pages/Platform/Organizations.tsx`

- List all organizations.
- Create organization.
- Show status, companies count, members count.

### Navigation

Sidebar Organization section:

- Overview
- Companies
- Audit Log

Sidebar Platform section (platform administrators only):

- Organizations

---

## 7. Authorization

- Organization routes use `organization.required` + `organization.admin` + action-specific `organization.permission`.
- Both `organization.admin` and action permissions are resolved through `OrganizationRolePermissionMap`, not by directly reading the role in the controller.
- Organization members have no organization administration permissions.
- Platform provisioning uses `platform.organizations.provision` from `PermissionCatalog` and `AuthorizationService::platformAllows()`.
- Organization admins cannot access platform provisioning.
- Platform administrators without organization admin membership cannot access organization administration.
- Organization membership still does not grant company access.

---

## 8. Tests

Added:

- `tests/Feature/Organization/OrganizationAdministrationTest.php`
- `tests/Feature/Platform/PlatformOrganizationTest.php`

Covered:

- Organization overview access.
- Profile and preference update.
- Last-administrable-organization suspension guard.
- Suspension when another admin organization exists.
- Organization member denial.
- Organization audit scoping.
- Suspended organization context rejection.
- Platform organization provisioning.
- Creator becomes organization admin.
- Platform provision audit event.
- Non-platform denial.
- Organization-admin-only denial from platform.
- Organization code uniqueness.

Full suite after M3-A:

```text
286 passed, 13 failed
```

The remaining 13 failures are the same known pre-existing Architecture, Branding, Dashboard report-shape, Database cascade, ExampleTest, Profile route/UI, Reports shape, and insufficient-stock failures.

---

## 9. Remaining Work

**M4 planning:** Operational company isolation is specified in

- `docs/architecture/m4-0-operational-company-isolation-audit.md`
- `docs/architecture/m4-operational-isolation-matrix.md`

M4-A ownership/migrations are implemented; M4-B through M4-G are not.

Completed in later M3 phases:

- Organization member list and membership lifecycle (M3-B).
- Organization invitations (M3-C).
- Organization owner role, ownership transfer, and last-owner guard (M3-B).
- Organization role assignment UI (M3-B).
- Company access assignment restricted to active organization members (M3-E).

Still outstanding:

- Company membership status separate from organization membership status.
- Company-scoped member administration (`company.members.manage` route).
- Operational record company scoping (M4).
- Platform settings/utilities accessibility without a company.
- Platform recovery for a locked organization.

Final full-suite status after M3-B/C/E/F: `307 passed, 13 failed`, with the same known pre-existing failures.
