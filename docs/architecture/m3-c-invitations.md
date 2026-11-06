# Invenos M3-C — Organization Invitations

**Status:** Implemented

## Delivered

- `invitations` table with:
  - organization and optional company scope
  - invited email
  - organization role and optional company role
  - hashed token
  - inviter and acceptor references
  - expiry, sent, accepted, and revoked timestamps
- Hashed, single-use invitation tokens.
- Seven-day expiry.
- Email delivery attempt with a shareable invitation link fallback.
- Invitation administration:
  - `GET /organization/invitations`
  - `POST /organization/invitations`
  - `POST /organization/invitations/{invitation}/revoke`
- Public acceptance:
  - `GET /invitations/{token}`
  - `POST /invitations/{token}`
- New-user acceptance creates the account, organization membership, and optional company membership atomically.
- Existing users can accept additional organization invitations by authenticating with their password.
- Expired, revoked, and already-accepted invitations are rejected.
- Cross-organization company preassignment is rejected.
- Ownership cannot be invited; it must be transferred.
- Invitation audit events:
  - `organization.invitation_created`
  - `organization.invitation_accepted`
  - `organization.invitation_revoked`

## Security

- Tokens are stored as SHA-256 hashes, never plaintext.
- Invitation acceptance requires a valid token and matching email.
- Existing users must authenticate before membership is granted.
- Inactive users cannot use the existing-user acceptance path.
- Invitation roles are limited to `admin`/`member`; owner is transfer-only.
- Company preassignment is validated against the active organization.
- Invitation acceptance is atomic with membership creation.

## Tests

`tests/Feature/Organization/OrganizationInvitationTest.php` covers creation, hashing, mail, new-user acceptance, existing-user acceptance, expiry, revocation, cross-organization company rejection, owner-role rejection, active-member duplicate rejection, and invitation listing.
