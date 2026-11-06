# Invenos M3-E/F — Company Access Administration and Administration UI

**Status:** Implemented

## Company access administration

- Company member assignment now accepts only **active organization members**.
- Users can no longer be silently added to an organization by assigning them to a company.
- New users must join the organization through an invitation before company access can be granted.
- Organization admins can:
  - view company members and roles
  - assign active organization members to companies
  - choose company roles
  - remove company membership through the existing member sync
  - see a member’s company access from the organization members screen
- Cross-organization company IDs remain rejected.
- Suspended/revoked organization members cannot be assigned to companies.
- Company member assignment still requires at least one company admin.

## Administration UI

### Organization

- Overview/profile/status/preferences
- Members with roles, statuses, company access, and ownership transfer
- Invitations with invite creation, status, expiry, revoke, and shareable link
- Companies with creation, editing, member assignment, and status
- Audit log scoped to the active organization

### Platform

- Organization provisioning for platform administrators

### Settings

- The old mock user-administration screen is removed.
- `/settings/users` and `/settings/permissions` provide a clear “moved” explanation and links to Organization > Members and Invitations.
- Mutation endpoints remain disabled with HTTP 501.

## Authorization

- Organization administration remains `organization.required` + `organization.admin`.
- Owner/admin distinction is enforced inside membership and ownership operations.
- Company assignment requires active organization membership.
- Platform organization provisioning uses `platform.organizations.provision`.
- Company operations remain company-scoped.
- Organization membership does not grant company access.

## Tests

- `tests/Feature/Organization/OrganizationAdministrationTest.php`
- `tests/Feature/Organization/OrganizationMemberManagementTest.php`
- `tests/Feature/Organization/OrganizationInvitationTest.php`
- `tests/Feature/Platform/PlatformOrganizationTest.php`
- Existing company/authorization/security suites remain green.

Full suite after M3-B/C/E/F:

```text
307 passed, 13 failed
```

The remaining 13 failures are the same known pre-existing Architecture, Branding, Dashboard report-shape, Database cascade, ExampleTest, Profile route/UI, Reports shape, and insufficient-stock failures.
