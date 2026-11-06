# M1 — Organization & Company Foundation

**Status:** Implemented (M1 only)  
**Date:** 2026-11-02  
**Branch:** `variation/clothing-erp`  
**Predecessor:** `docs/architecture/multi-company-foundation-audit.md`

---

## 1. Purpose

M1 establishes the organizational spine for Invenos:

- An **Organization** is the business group/account at the top of the hierarchy.
- A **Company** is an independent operational business owned by exactly one organization.
- Users can be members of organizations and companies.

M1 deliberately does **not** scope operational data (sales, purchases, inventory, expenses, reports) to companies. That is deferred to later milestones. The existing single-business Core must continue to behave exactly as before.

---

## 2. Definitions

| Entity | Definition |
| --- | --- |
| Organization | The ownership/account boundary. Owns one or more companies. Holds the shared identity of the business group. |
| Company | An operational retail/business entity inside an organization (e.g. Lahore Retail, Nankana Retail, Wholesale Operations). |
| Organization membership | A user's access to an organization. |
| Company membership | A user's access to one company. A user may belong to several companies, in one or several organizations. |

A company belongs to exactly one organization. An organization may own any number of companies. Company names may repeat across organizations; company codes are unique **within** an organization.

---

## 3. Relationship diagram

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ COMPANIES : owns
    ORGANIZATIONS ||--o{ ORGANIZATION_USER : memberships
    USERS ||--o{ ORGANIZATION_USER : belongs_to
    COMPANIES ||--o{ COMPANY_USER : memberships
    USERS ||--o{ COMPANY_USER : belongs_to
```

---

## 4. Database schema

### `organizations`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | bigint unsigned | primary key |
| `name` | varchar(255) | required |
| `code` | varchar(50) | required, globally unique |
| `status` | enum(`active`,`inactive`) | default `active`, indexed |
| `created_at`, `updated_at` | timestamp | |
| `deleted_at` | timestamp | soft deletes |

### `companies`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | bigint unsigned | primary key |
| `organization_id` | bigint unsigned | FK → `organizations.id`, cascade delete |
| `name` | varchar(255) | required; not globally unique |
| `code` | varchar(50) | required |
| `legal_name` | varchar(255) | nullable |
| `status` | enum(`active`,`inactive`) | default `active` |
| `created_at`, `updated_at` | timestamp | |
| `deleted_at` | timestamp | soft deletes |

Indexes:

- `unique(organization_id, code)` — company code is unique inside its organization.
- `index(organization_id, status)` — active-company lookups by organization.

### `organization_user`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | bigint unsigned | primary key |
| `organization_id` | bigint unsigned | FK → `organizations.id`, cascade delete |
| `user_id` | bigint unsigned | FK → `users.id`, cascade delete |
| `created_at`, `updated_at` | timestamp | |

Constraints:

- `unique(organization_id, user_id)` — no duplicate membership.
- `index(user_id)` — reverse lookup (all organizations for a user).

### `company_user`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | bigint unsigned | primary key |
| `company_id` | bigint unsigned | FK → `companies.id`, cascade delete |
| `user_id` | bigint unsigned | FK → `users.id`, cascade delete |
| `created_at`, `updated_at` | timestamp | |

Constraints:

- `unique(company_id, user_id)` — no duplicate membership.
- `index(user_id)` — reverse lookup (all companies for a user).

---

## 5. Membership architecture decision

### What was implemented

- Separate `organization_user` and `company_user` pivot tables.
- `Organization::users()`, `Company::users()`, `User::organizations()`, `User::companies()` `belongsToMany` relationships.
- Unique composite keys prevent duplicate membership.

### What was intentionally not implemented

- **No role column on the pivots.** The existing authorization system is:
  - `users.role` (`admin` / `salesman`) for coarse checks.
  - Spatie `HasRoles` + 35 seeded permissions (currently not enforced on routes).
- Adding a parallel role/permission column now would create a third authorization system before the existing one is reconciled. Company-specific roles will be introduced in a later milestone, after deciding whether to:
  - use Spatie teams with `company_id` as the team key, or
  - add `role` to `company_user` and map it to Spatie permissions, or
  - keep organization-level roles and add company capabilities separately.
- **No permission enforcement was added.** M1 changes no route middleware, policies, or gates. Existing behavior is preserved.

### Future integration path

1. Decide the company-role vocabulary (e.g. company admin, manager, cashier).
2. Add `role` to `company_user` **or** enable Spatie teams with a company-scoped team key.
3. Introduce a `CompanyContext` resolved server-side from the authenticated user's membership.
4. Add route middleware/policies that validate company membership on every request.
5. Replace the dead `BusinessContext` with the new context.

---

## 6. Migration and backfill strategy

### Migrations

| File | Purpose |
| --- | --- |
| `2026_11_02_000001_create_organizations_table.php` | Creates `organizations`. |
| `2026_11_02_000002_create_companies_table.php` | Creates `companies` with org FK and scoped code uniqueness. |
| `2026_11_02_000003_create_organization_user_table.php` | Creates organization memberships. |
| `2026_11_02_000004_create_company_user_table.php` | Creates company memberships. |
| `2026_11_02_000005_backfill_default_organization_and_company.php` | Creates one default foundation and attaches existing users. |

### Backfill behavior

`2026_11_02_000005_backfill_default_organization_and_company.php`:

1. Reads `settings.values.business.business_name` when available; falls back to `Invenos`.
2. Creates (or reuses) an organization with code `DEFAULT`.
3. Creates (or reuses) a company with code `MAIN` under that organization.
4. Attaches every non-deleted user to the default organization and company using `insertOrIgnore`.
5. Is idempotent: repeated runs do not duplicate organizations, companies, or memberships.

The backend name and IDs are never hardcoded in application code. Only the migration uses the stable `DEFAULT` / `MAIN` codes to identify the rows it manages.

### What is not backfilled

No operational table is changed in M1. There is no `company_id` on:

- `sales`, `sale_items`
- `purchase_bills`, `purchase_bill_items`
- `expenses`
- `returns`, `return_items`
- `financial_transactions`
- `products`
- `contacts`
- `inventory_transactions`
- `audit_logs`

Those are reserved for the company-scoping milestones.

### Rollback

`down()` is conservative:

- Deletes memberships belonging to the default organization and default company.
- Deletes the default company (`MAIN`).
- Deletes the default organization (`DEFAULT`) **only if no company still references it**.

Rollback limitations:

- It cannot distinguish the migration-created default rows from rows later created by a user with the same codes.
- If a later milestone adds foreign keys to companies, the default company must not be hard-deleted while it owns operational data. Rollback is therefore only guaranteed safe during M1, before operational scoping.

---

## 7. BusinessContext findings

`app/Services/BusinessContext.php` remains **dead code**:

- It hardcodes `id = '1'` and `name = 'Invenos'`.
- No service constructor accepts it.
- No middleware, controller, or view calls it.
- ADR-006's claim that every service receives it is not true.

**Decision for M1:** leave it untouched for backward compatibility (it has no references to break) and document that it must be replaced by a server-resolved `CompanyContext` in a later milestone. M1 does not introduce fake active-company resolution.

---

## 8. Frontend and Inertia

M1 makes no UI changes:

- No company switcher.
- No `company`/`companies` shared Inertia props.
- No navigation changes.
- No global Eloquent scopes.

Future integration point (later milestone):

- Resolve the active company in middleware after `auth`.
- Share `company`, `companies`, and `capabilities` from `HandleInertiaRequests`.
- Add the switcher to `Header` / the mobile drawer.
- Hydrate the client auth/permission context from server props.

---

## 9. What M1 implements

- `App\Models\Organization`
- `App\Models\Company`
- `User::organizations()` and `User::companies()`
- Four schema tables plus the backfill
- Model/relationship/backfill/compatibility tests
- This document

## 10. What is intentionally deferred

- Company-scoped sales, purchases, expenses, inventory, returns, financial transactions.
- Inventory locations, warehouses, stock balances, transfers.
- Company selector UI and company-aware Inertia props.
- Company-specific settings/pricing/assortment.
- Consolidated reporting.
- Spatie teams / company-specific roles.
- Company authorization middleware and global scopes.
- Salesman commissions, stitching, production, subscriptions/billing.

---

## 11. Testing

Tests live in `tests/Feature/Foundation/`:

| Test | Covers |
| --- | --- |
| `OrganizationTest` | Creation, multiple companies, unique code, active scope, soft delete. |
| `CompanyTest` | Organization ownership, scoped code uniqueness, repeated names, status, optional legal name, soft delete. |
| `MembershipTest` | Multiple company memberships, multiple organization memberships, duplicate prevention, independence of the two pivots. |
| `DefaultFoundationBackfillTest` | Default rows, idempotency, existing-user attachment, rollback. |
| `FoundationCompatibilityTest` | Login, dashboard, POS, sales/purchase lists, inventory/product pages, reports, contacts, settings. |

Run:

```bash
php artisan test --filter=Foundation
```

### Results (2026-11-02)

| Suite | Result |
| --- | --- |
| M1 Foundation suite | **29 passed** (54 assertions) |
| Full test suite | **166 passed, 38 failed** (548 assertions) |

**No failure is in `Tests\Feature\Foundation` and no failure references organizations, companies, or memberships.** The 38 failures are pre-existing and fall into these groups:

- `UserFactory` does not provide `username`, while `users.username` is NOT NULL/unique. This causes the Auth and Profile `QueryException` failures.
- `ExampleTest` expects `/` to return 200; the app correctly redirects guests to login (302).
- `RegistrationTest` returns 500 because `RegisteredUserController` does not supply `username`.
- `SettingsTest`, `ProductsTest`, `PurchasesTest`, `BrandingTest`, and the Contacts HTTP tests fail around session/auth assumptions unrelated to M1.
- `ReportsTest` and `DashboardTest` expect older report array shapes.
- `Database\SalesTest` expects a soft delete to hard-delete sale items.
- `ArchitectureTest` expects domain subdirectories that do not exist.

`SettingsTest::can update business settings` passes in isolation; the full-suite failure is an existing test-order/auto-increment assumption, not an M1 regression.

### Migration verification

- The full migration chain (51 existing + 5 M1 migrations) ran from scratch against the `invenos_testing` database.
- The backfill attachment path was exercised by creating a user and re-running the migration (`test_backfill_attaches_existing_users_to_the_default_foundation`).
- The development/production database (`invenos_snapshot`) was **not** migrated during implementation.

---

## 12. Risks and follow-ups

| Risk | Notes |
| --- | --- |
| Dead `BusinessContext` | Still hardcoded; must be replaced before any company-aware feature ships. |
| No company authorization | Membership tables exist but are not enforced. Until middleware/policies land, access is still installation-wide. |
| Existing Spatie permissions unused | The permission model must be reconciled before adding company roles. |
| Default org/company codes | `DEFAULT` / `MAIN` are migration identifiers; they must not be treated as permanent business identifiers in application logic. |
| Rollback of the backfill | Safe only before operational company scoping; later milestones must add guards. |
| User factory | Existing `UserFactory` does not supply `username`, which is NOT NULL/unique. M1 tests create users explicitly. This is a pre-existing issue, not introduced by M1. |

---

## 13. M2 recommendation

**M2 — Company Context & Membership Enforcement (no operational scoping yet):**

1. Add `CompanyContext` (request-scoped) and replace the dead `BusinessContext`.
2. Resolve the active company from the authenticated user's memberships.
3. Share the active company and accessible companies through Inertia.
4. Add company membership middleware and policies.
5. Decide the company-role model and integrate it with Spatie.
6. Only after context and authorization are proven, begin the operational `company_id` scoping milestone.
