# Organization and Company Context Separation

## Purpose

This milestone separates three previously entangled concerns:

- **Organization administration** — companies, organization membership, and future organization-level structure.
- **Company operations** — company-specific sales, inventory, purchases, expenses, users, and settings.
- **User operational context** — the temporary company a user chooses to operate in.

Before this change, company management lived under `/settings/companies` and depended on `CompanyContext::organization()`. That made organization administration require an active company and mixed organization authority with company settings.

## Responsibility Model

### Organization owns

- Companies
- Organization membership
- Company membership administration
- Organization-level configuration
- Future warehouses, consolidated reporting, and organizational structure

### Company owns

- Operational company context
- Sales, purchases, expenses, inventory, and financial operations
- Company settings and operational users/permissions
- Future company-scoped records and warehouses

### User context owns

- The active company selected for operations
- The active organization selected for organization administration
- No authority of its own; switching only changes selection

## OrganizationContext

`App\Domains\Organization\OrganizationContext` is a Laravel scoped container binding. It is never a static singleton and never depends on `CompanyContext`.

It exposes:

```php
$context->organization();              // ?Organization
$context->organizationId();            // ?int
$context->accessibleOrganizations();   // Collection
$context->role();                      // ?OrganizationRole
$context->isAdmin();                   // bool
$context->hasOrganization();           // bool
$context->requireOrganization();       // Organization or 403
```

`ResolveOrganizationContext` runs as global web middleware before Inertia sharing. It:

1. Loads active organizations where the authenticated user has membership.
2. Uses `active_organization_id` from the session when valid.
3. Auto-selects only when exactly one organization is accessible.
4. Leaves context empty when multiple organizations are accessible and no explicit selection exists.
5. Clears invalid session organization IDs.
6. Never reads `CompanyContext`.

`OrganizationResolver` centralizes accessibility, role lookup, and admin-organization filtering. A user can access an organization only when the user is active, not soft-deleted, has an organization membership, the organization is active, and the organization is not soft-deleted.

## Organization Administration Authorization

Organization administration uses an explicit role on `organization_user`:

- `admin` — may administer organization structure.
- `member` — may belong to the organization but not administer it.

The migration `2026_11_02_000007_add_role_to_organization_user_table` adds the role with a safe default of `member` and backfills existing global administrators as organization admins.

This is not a third permission framework. It mirrors the existing `company_user.role` approach and avoids enabling Spatie teams or introducing a parallel permission system.

Authorization is enforced by middleware, not frontend visibility:

- `organization.required` — requires a resolved organization, redirecting to `/organization/select` when absent.
- `organization.admin` — outer gate requiring an organization owner or admin role.
- `organization.permission:*` — action-specific organization permission from the current role map.

Organization administrators do **not** gain company access. Company administrators do **not** gain organization administration.

## Company Operational Authorization

Company operations remain guarded by `company.required` and `company.permission:*`. Company roles on `company_user` map to company permissions. `users.role` remains a platform/global legacy role:

- Platform/global settings and utilities remain behind `settings.access` and `utilities.access`.
- Platform administration is not organization administration.
- Organization administration does not bypass company permissions.

## Company Switching

`POST /company/switch` remains user-context-scoped and independent:

- Requires authentication.
- Validates active company membership.
- Validates organization membership.
- Validates company and organization status.
- Rejects foreign or inactive companies.
- Updates `active_company_id` and aligns `active_organization_id` to the company's organization.
- Does not create companies, modify memberships, or grant organization administration.

Company resolution filters accessible companies to the active organization. If no organization is resolved and exactly one company is accessible, the company's organization is derived. If multiple companies are accessible without an active organization, no company is selected and the user remains in Workspace.

## Organization Administration Without an Active Company

Organization routes are registered outside the `company.required` group:

```text
auth
organization.required
organization.admin
    /organization/companies
```

An organization administrator can therefore:

- Have no active company.
- Have no company membership.
- Have had company membership revoked.
- Have an inactive previous company.
- Access organization administration as long as organization membership and organization admin role remain valid.

`Organization/Companies` does not use the company settings layout. It is reachable from the organization navigation section, not from company settings.

## Routes and Navigation

| Concern | Route |
| --- | --- |
| Organization company management | `/organization/companies` |
| Organization selection | `/organization/select` |
| Organization switch | `POST /organization/switch` |
| Company switching | `POST /company/switch` |
| Company settings | `/settings/*` |
| Legacy company management entry | `GET /settings/companies` redirects to `/organization/companies` |

Frontend navigation:

- Organization administration lives in Workspace, not the company operational sidebar.
- Workspace links require the current organization's `organizationPermissions` entries; `organizationAdmin` remains a compatibility fallback.
- Company settings no longer list Companies.
- The company switcher’s “Manage companies” link points to `/organization/companies`.
- Organization selection is available when the user administers multiple organizations.
- Frontend visibility is not treated as authorization; every organization route enforces backend middleware.

## Inertia Sharing

`HandleInertiaRequests` now shares:

- `organization` — from `OrganizationContext`, not `CompanyContext`.
- `organizations` — accessible organizations with role metadata.
- `organizationAdmin` — whether the current organization role is admin.
- `organizationPermissions` — current organization role's canonical permission names.
- `organizationRole` — current organization role value.
- `auth.user.is_platform_admin` — platform/global administrator flag.
- Existing `company`, `companies`, `permissions`, and settings props remain operational.

## Backward Compatibility

- Existing organizations, companies, memberships, and company switching are preserved.
- Existing company operations and settings remain in place.
- `/settings/companies` redirects to the organization-scoped route.
- There is one company management implementation, not two.
- Operational records now carry `company_id` and `organization_id` ownership from M4.
- No database records were deleted or rewritten by this milestone.

## Warehouse Integration

Warehouses remain out of scope. A future warehouse model should reference `organization_id` and optionally a company at the operational layer, without changing the organization administration boundary established here.

## M4 Operational Scoping

M4 completed operational `company_id` scoping for sales, purchases, expenses, inventory, and related records. `CompanyScope` filters operational reads, `CompanyGuard` validates writes, and record-level access checks prevent cross-company and cross-organization access. Organization administration remains independent of operational company context.

## Remaining Risks

- Existing installations must run the organization-role migration before organization administration is available.
- A global administrator who is not an organization member cannot administer that organization; this is intentional.
- Multiple-organization selection uses session state only; durable organization preference is deferred.
- Spatie remains installed but unused for organization or company authority. Consolidating all authorization later is out of scope.
