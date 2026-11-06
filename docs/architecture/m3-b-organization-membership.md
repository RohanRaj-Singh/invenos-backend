# Invenos M3-B — Organization Membership Lifecycle

**Status:** Implemented

## Delivered

- Organization membership status: `active`, `suspended`, `revoked`.
- Membership lifecycle timestamps: `invited_at`, `joined_at`, `suspended_at`, `revoked_at`.
- Organization roles: `owner`, `admin`, `member`.
- Owner backfill for existing organizations.
- Owner-only ownership transfer.
- Last-owner / active-admin guard.
- Organization member administration:
  - `GET /organization/members`
  - `PUT /organization/members/{user}`
  - `POST /organization/owner`
- Organization members screen with role/status editing, company access badges, and ownership transfer.
- Organization-scoped audit events:
  - `organization.member_updated`
  - `organization.owner_transferred`

## Rules

- Only active `owner`/`admin` members can manage organization members.
- A member cannot change their own role or status.
- Only the active owner can transfer ownership.
- Ownership transfer makes the previous owner an organization admin.
- The owner cannot be suspended, revoked, or demoted through the member update path; ownership must be transferred first.
- At least one active owner/admin must remain.
- Suspended/revoked organization members lose organization and company access because both resolvers require active organization membership.
- Company assignment requires an active organization membership.

## Tests

`tests/Feature/Organization/OrganizationMemberManagementTest.php` covers member listing, role promotion, owner assignment denial, ownership transfer, self-change denial, suspension/revocation access loss, non-admin denial, and suspended-member company assignment rejection.
