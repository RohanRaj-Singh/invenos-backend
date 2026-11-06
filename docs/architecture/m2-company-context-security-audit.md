# M2-A — Company Context & Authorization Architecture Audit

**Date:** 2026-11-02  
**Type:** Read-only architecture and security audit  
**Branch:** `variation/clothing-erp`  
**M1 state:** Implemented but uncommitted; preserved unchanged by this audit  
**Deliverable:** This document only

**Evidence tags**

| Tag | Meaning |
| --- | --- |
| **[VERIFIED]** | Confirmed from source, routes, config, tests, or the live schema |
| **[INFERRED]** | Logical conclusion from verified evidence |
| **[RECOMMENDED]** | Proposed M2 design; not implemented |
| **[DEBT]** | Existing technical debt or security gap |
| **[UNRESOLVED]** | Requires a product/architecture decision |

---

## 1. Executive Summary

M1 gave Invenos the **data structures** for organizations, companies, and memberships. It did not give the application a **company context** or any company-aware authorization. Today, every authenticated user still operates against the entire installation.

The audit confirms:

1. **Authentication is session-based with one guard.** `config/auth.php` defines only the `web` guard (session driver, Eloquent `User` provider). There is no API guard and no Sanctum-authenticated route. Sanctum is installed but unused.
2. **Inactive users are not blocked at login.** `LoginRequest::authenticate()` checks only the credential and password. `User::scopeActive()` exists but is never used in authentication. Soft-deleted users are excluded by Eloquent's soft-delete scope; inactive `active = false` users are not.
3. **Sessions are database-backed and suitable for an active company ID — with conditions.** `SESSION_DRIVER=database`, lifetime 120 minutes, `same_site=lax`, `http_only=true`, JSON serialization, and `SESSION_ENCRYPT=false`. A server-side session can hold `active_company_id`, but it must be revalidated against membership and status on every request.
4. **`BusinessContext` is still dead code.** It hard-codes `id='1'` / `name='Invenos'`, has no references outside itself, and is not injected anywhere. ADR-006 remains inaccurate.
5. **Authorization is mostly absent.** Routes use `auth` only. The only server-side restrictions are the `lifecycle.*` gates (`isAdmin()`), the admin check inside `BackupController`, and lifecycle policies registered through `RecordLifecycleService`. Spatie roles/permissions are seeded but never checked. The visible frontend permission system is an in-memory mock.
6. **M1 membership is permissive.** A user can belong to multiple companies and multiple organizations, but a company membership can exist without the corresponding organization membership. Company and organization statuses are not enforced anywhere. Soft-deleted organizations do not automatically block their companies.
7. **M2 must not start operational company scoping yet.** The context and authorization layer must be built and proven first. Scoping sales, purchases, inventory, and reports before fixing route authorization would multiply the existing exposure.

**Recommended direction:** add a request-scoped `CompanyContext`, a `ResolveCompanyContext` middleware, server-side membership/status validation, a validated company-switch endpoint, company-aware policies, and server-authoritative Inertia props. Keep `BusinessContext` untouched until `CompanyContext` is proven, then remove it. Do **not** add `company_id` to operational tables in M2.

---

## 2. Current Authentication Architecture

### 2.1 Configuration [VERIFIED]

`config/auth.php`:

| Setting | Value |
| --- | --- |
| Default guard | `web` |
| Guards | `web` only (driver `session`, provider `users`) |
| Provider | `eloquent`, model `App\Models\User` |
| Password broker | `users`, table `password_reset_tokens`, expire 60 min, throttle 60 s |
| Password confirmation timeout | 10,800 s (3 hours) |

There is **no** `api` guard, no token guard, and no multi-guard configuration. `laravel/sanctum ^4.0` is installed, but `bootstrap/app.php` registers only `web` and `commands` routes, and there is no `routes/api.php`.

### 2.2 Login flow [VERIFIED]

- `GET /login` → `AuthenticatedSessionController@create` renders Inertia `Auth/Login`.
- `POST /login` → `AuthenticatedSessionController@store` calls `LoginRequest::authenticate()`, then `$request->session()->regenerate()`, then redirects to `redirect()->intended(route('dashboard'))`.
- `LoginRequest::authenticate()`:
  - Rate-limits 5 attempts per `login|ip` key.
  - Uses `login` input; if it validates as an email, authenticates by `email`, otherwise by `username`.
  - Calls `Auth::attempt([...], $remember)`.
  - Does **not** include `active = 1` or a deleted/status condition.
- The login page posts `login`, `password`, and `remember` (`resources/js/Pages/Auth/Login.tsx`).
- Remember-me is supported through the `remember` boolean and Laravel's session guard.

### 2.3 Logout flow [VERIFIED]

`AuthenticatedSessionController@destroy`:

1. `Auth::guard('web')->logout()`.
2. `$request->session()->invalidate()`.
3. `$request->session()->regenerateToken()`.
4. Redirects to `/` (which then redirects guests to login).

Because `invalidate()` clears the entire session, any active-company value stored in the session is lost on logout.

### 2.4 Registration [VERIFIED + DEBT]

- `GET/POST /register` are exposed under the `guest` middleware.
- `RegisteredUserController::store()` creates a user with only `name`, `email`, `password`.
- `users.username` is `NOT NULL UNIQUE` with no database default.
- The registration screen therefore returns 500 in the current schema, and the `RegistrationTest` failures confirm it.
- If it were fixed, the new user would default to `role = salesman`, `active = true`, with **no organization or company membership**.

### 2.5 Password reset and confirmation [VERIFIED]

- Standard Breeze controllers: `PasswordResetLinkController`, `NewPasswordController`, `ConfirmablePasswordController`, `PasswordController`.
- Password reset uses the `users` broker and `password_reset_tokens`.
- Password confirmation stores `auth.password_confirmed_at` in the session.
- Password reset does not invalidate other active sessions.
- Existing `PasswordResetTest` / `RegistrationTest` failures are pre-existing; some are caused by `UserFactory` not supplying `username`.

### 2.6 Inactive and soft-deleted users [VERIFIED]

| Case | Behavior |
| --- | --- |
| `active = false` | **Can still log in.** No auth or middleware check uses `active`. `User::scopeActive()` is unused. |
| `deleted_at` set | Excluded from Eloquent queries by `SoftDeletes`; the Eloquent user provider will not resolve them, so they cannot authenticate. |
| `active` changed while logged in | Existing session remains valid; no per-request active check. |

**M2 implication:** a user's company access must be revalidated on every request, and M2 should also decide whether an inactive user's existing session should be invalidated. That is a separate security fix but directly relevant to "revoked access" semantics.

### 2.7 Answers

| # | Question | Answer |
| --- | --- | --- |
| 1 | Is authentication session-based? | **Yes.** `web` guard, session driver. |
| 2 | Which guard authenticates normal web requests? | `web` (`config/auth.php`). |
| 3 | Where is the authenticated user resolved? | Laravel's `SessionGuard` / `EloquentUserProvider`; controllers use `$request->user()`, `auth()->user()`, `auth()->id()`. |
| 4 | What happens on login? | `LoginRequest::authenticate()` → `Auth::attempt` → session regenerate → intended redirect. |
| 5 | What happens on logout? | `Auth::guard('web')->logout()` → session invalidate → token regenerate → `/`. |
| 6 | How are inactive users handled? | **They are not.** `active` is not checked at login or per request. |
| 7 | Multiple guards? | **No.** Only `web`. |
| 8 | API authentication? | **No active API auth.** Sanctum is installed but no guard/routes use it. `/api/dashboard/metrics` is a web route and is **publicly accessible**. |
| 9 | Assumptions complicating company switching? | One global user identity; session cleared on logout; no active-company state; inactive users still valid; frontend auth is a separate mock; no membership validation. |

### 2.8 Authentication files

```
config/auth.php
app/Http/Controllers/Auth/AuthenticatedSessionController.php
app/Http/Controllers/Auth/RegisteredUserController.php
app/Http/Controllers/Auth/PasswordResetLinkController.php
app/Http/Controllers/Auth/NewPasswordController.php
app/Http/Controllers/Auth/ConfirmablePasswordController.php
app/Http/Controllers/Auth/PasswordController.php
app/Http/Requests/Auth/LoginRequest.php
app/Models/User.php
routes/auth.php
resources/js/Pages/Auth/Login.tsx
```

---

## 3. Session Architecture

### 3.1 Configuration [VERIFIED]

`config/session.php` and `.env`:

| Setting | Value |
| --- | --- |
| Driver | `database` |
| Lifetime | 120 minutes |
| Expire on close | `false` |
| Encrypt session data | `false` |
| Serialization | `json` |
| Table | `sessions` |
| Cookie | `invenos-session` (derived from `APP_NAME`) |
| Path | `/` |
| Domain | `null` |
| Secure | unset (`SESSION_SECURE_COOKIE`) — depends on request/HTTPS |
| HTTP only | `true` |
| Same-site | `lax` |
| Partitioned | `false` |
| Queue connection | `database` |
| Test session driver | `array` (`phpunit.xml`) |

The `sessions` table is created by `0001_01_01_000000_create_users_table.php` with `id` (primary), nullable indexed `user_id`, `ip_address`, `user_agent`, `payload` (`longText`), and indexed `last_activity`.

### 3.2 Existing session usage [VERIFIED]

A repository search finds session use only for:

- Auth: `status`, `url.intended`, `auth.password_confirmed_at`, regeneration/invalidation.
- Flash messages: `success`, `error`, `warning`, `info` in `HandleInertiaRequests`.
- Backup screen: `restore_preview`, `restore_run_id`, `verify_result`.
- Login/password-reset `status` messages.
- Profile `status`.

There is **no** active-business or active-company session key anywhere.

### 3.3 Is the session suitable for `active_company_id`?

**Yes, with server-side validation.** The session is server-side (database), and the session ID cookie is protected by Laravel's encrypted-cookie middleware. However:

- `SESSION_ENCRYPT=false` means the session **payload is stored unencrypted** in the `sessions` table. Database access can read session contents. The company ID itself is not a secret, but any sensitive session value would be exposed.
- The client cannot directly edit the session payload, but a stolen/replayed session cookie can impersonate the user until expiry.
- A user can only select a company through a server endpoint. The server must never trust a client-supplied company ID merely because it was placed in the session.
- The active company must be **revalidated on every request**: membership still exists, company is active, organization is active, user is active/not deleted.
- Session values can become stale when an admin revokes membership or deactivates a company/organization.

### 3.4 Persistence across login sessions

- Current logout invalidates the whole session, so an active company stored in the session is lost.
- M2 can accept session-only persistence (the user reselects on next login) or add a durable preference such as `users.last_company_id` or `company_user.is_default`.
- If a durable preference is added, it must be validated exactly like the session value. Do not treat it as authorization.
- A "remember my company" cookie is **not recommended**; if used, it must be signed/encrypted and revalidated. A user preference row is safer and easier to audit.

### 3.5 Session switching recommendations [RECOMMENDED]

- On login: do not carry an active company from a pre-login session. Resolve after authentication.
- On company switch: validate membership and statuses, then `session()->put('active_company_id', $company->id)`.
- Consider `session()->regenerate()` on company switch to rotate the session ID (defense-in-depth against fixation). At minimum, keep CSRF protection and `same_site=lax`.
- On logout: `invalidate()` already clears the company; no extra work.
- In tests: use `withSession(['active_company_id' => $id])`, `Session::flush()`, and separate requests to prove no leakage.

---

## 4. BusinessContext Findings

### 4.1 Current implementation [VERIFIED]

`app/Services/BusinessContext.php`:

- Private static singleton.
- Hard-coded `id = '1'`, `name = 'Invenos'`.
- `current()` and `id()` methods.
- A TODO comment about resolving from the authenticated user's business in a future phase.

### 4.2 Usage [VERIFIED]

A full search finds only the class's own docblock and definitions:

```
app/Services/BusinessContext.php:6
app/Services/BusinessContext.php:13
app/Services/BusinessContext.php:14
app/Services/BusinessContext.php:16
```

- No service constructor accepts it.
- No middleware resolves it.
- No controller, job, command, view, or test references it.
- `tests/Feature/Architecture/ArchitectureTest.php::test_business_context_exists` only asserts the class exists.

**ADR-006's claim that "every service constructor accepts it" is false.** The class is dead scaffolding.

### 4.3 Business identity elsewhere [VERIFIED]

- `SettingService::get()` reads the single global `settings` row and caches it under `app_settings`.
- Business name appears in `settings.business.business_name`.
- Frontend reads business name in `Auth/Login.tsx`, print components, report layout, and settings pages.
- `Sidebar.tsx` and `Header.tsx` hard-code the brand string `Invenos`; `Header.tsx` hard-codes the avatar initials `DA`.
- `BrandingService` writes to the same global settings; `BrandingController` is not routed.

### 4.4 Recommendation [RECOMMENDED]

- **Do not rename or delete `BusinessContext` in M2.** It has no references, so leaving it temporarily is safe and avoids churn.
- Introduce `CompanyContext` as a new, request-scoped dependency.
- Mark `BusinessContext` deprecated in documentation; remove it only after M2 has replaced all business-context reads and a repository search proves zero references.
- Do **not** make `CompanyContext` a static singleton like `BusinessContext`. Use Laravel's scoped container binding so it resets per request and per test.
- Do **not** hardcode organization/company IDs in `CompanyContext`.

---

## 5. Authorization Architecture

### 5.1 `users.role` [VERIFIED]

- `users.role` is an enum `admin | salesman`, default `salesman`.
- `User::isAdmin()` returns `role === 'admin'`.
- `User::scopeActive()` exists but is unused in auth or authorization.
- Roles are global; there is no company dimension.

**Where roles are enforced:**

| Location | Enforcement |
| --- | --- |
| `app/Providers/AppServiceProvider.php` | Ten `lifecycle.*` gates, all `isAdmin()` |
| `app/Http/Controllers/BackupController.php` | `ensureAdmin()` → `abort_unless($user?->isAdmin(), 403)` |
| `app/Http/Controllers/ProductController.php` | `authorize('lifecycle.delete-products')`, `archive-products` |
| `app/Http/Controllers/SaleController.php` | `authorize('lifecycle.delete-sales')` |
| `app/Http/Controllers/PurchaseController.php` | `authorize('lifecycle.delete-purchases')` |
| `app/Http/Controllers/PaymentController.php` | `authorize('lifecycle.permanent-delete')` |
| `app/Http/Controllers/RecycleBinController.php` | `lifecycle.view-recycle-bin`, `restore-recycle-bin`, `permanent-delete` |
| `app/Http/Controllers/ClinicController.php` | `lifecycle.delete-sales`, `restore-recycle-bin` |

**Not enforced:** settings update, reports/exports, contact/expense CRUD, inventory adjustment, sale/purchase creation, return workflow, prescription images, audit log, system health, and many show/print endpoints.

**Duplication:** `users.role` is a second role system alongside Spatie. The frontend has a third, mock permission model.

### 5.2 Spatie Laravel Permission [VERIFIED]

- Package: `spatie/laravel-permission ^8.3`.
- `User` uses `HasRoles`.
- Permission tables created by `2026_07_25_194957_create_permission_tables.php`.
- `config/permission.php`:
  - `teams = false`
  - `team = null`
  - `team_foreign_key = team_id`
  - `register_permission_check_method = true`
  - `events_enabled = false`
  - cache key `spatie.permission.cache`
- Because teams are disabled, the permission migration did **not** create `team_id` on `roles`, `model_has_roles`, or `model_has_permissions`.
- `DatabaseSeeder` seeds 35 permissions and an `admin` role with all permissions, then assigns the seeded admin. It does **not** create a `salesman` Spatie role and does not sync `users.role` to Spatie roles.
- No controller, middleware, policy, or route calls `hasRole`, `hasPermissionTo`, `can`, or Spatie middleware. `register_permission_check_method` only registers the Gate hook; nothing gates on it.

**Technical support for company-scoped permissions:** Spatie teams can technically use `company_id` as the team key, but M2 would need to:

1. Add `team_id` columns to the Spatie tables (new migration) or rebuild them.
2. Set `teams = true` and a company-aware team resolver.
3. Decide how global/org roles coexist with company roles.
4. Re-seed permissions/roles per company or migrate existing assignments.

**Company-specific roles can be introduced without breaking existing global roles only if the migration strategy explicitly preserves the current admin role.** The simpler alternative is a `role` column on `company_user`, with policies mapping that role to permissions. That avoids changing the Spatie schema and keeps `users.role` as an org-level legacy flag until a later consolidation.

### 5.3 Frontend authorization [VERIFIED + DEBT]

`resources/js/features/auth/AuthContext.tsx` imports from `resources/js/data/users.ts`, an **in-memory mock user store** seeded with `admin/admin` and `saleem/1234`. It is not hydrated from `pageProps.auth.user`.

- `PermissionGuard` and `usePermission` check the mock store.
- `Sidebar` reads `pageProps.auth.user` for name/role display but renders every navigation item; it does not use permissions.
- `UsersList.tsx` calls `auth.can('settings', 'access')` from the mock context.
- `Permissions.tsx` reads and writes the mock permission set.
- `Header.tsx` hard-codes the brand and avatar.
- No `permissions` prop is shared by `HandleInertiaRequests`.

**Frontend permission checks are cosmetic.** Direct HTTP requests bypass them entirely.

### 5.4 Lifecycle policies [VERIFIED]

`LifecycleServiceProvider` registers `ProductPolicy`, `ContactPolicy`, `SalePolicy`, `PurchasePolicy`, `ConsultationPolicy`, and `PrescriptionPolicy` with `RecordLifecycleService`. These are not Laravel model policies and are only invoked by `RecordLifecycleService`.

- `ContactPolicy::canDelete()` checks dependencies but has no admin/role gate. `ContactController::destroy()` does not call `$this->authorize`, so any authenticated user can delete an eligible contact.
- `ProductPolicy::deleteBlocker()` counts all `SaleItem`/`PurchaseBillItem` rows globally; this will need a company filter once operational data is scoped.
- `SalePolicy` / `PurchasePolicy` reverse inventory and cash; they are company-blind.

---

## 6. Route Protection Summary

All business routes are inside one `Route::middleware('auth')` group in `routes/web.php`. There is **no** `permission:`, `role:`, or `can:` middleware anywhere. The nested `Route::middleware('auth')->prefix('api')` group is redundant.

### 6.1 Route groups

| Group | Auth | Role/permission middleware | Controller authorization | Notes |
| --- | --- | --- | --- | --- |
| `/` (dashboard) | Yes | No | None | Renders all installation data. |
| `/inventory/*` | Yes | No | Product delete/archive/unarchive admin gates | Stock adjustment has **no** permission check. |
| `/purchases/*` | Yes | No | Delete admin gate | Create/show/print open to any auth user. |
| `/sales/*` | Yes | No | Delete admin gate | POS/create/show/print/PDF open to any auth user. |
| `/expenses/*` | Yes | No | None | Store/update/destroy open to any auth user; destroy does not reverse the cash ledger. |
| `/contacts/*` | Yes | No | Delete uses `RecordLifecycleService`; policy has no admin gate | `edit` and `ledger` routes point to **missing methods**. |
| `/payments/*` | Yes | No | Destroy admin gate | `print/receipt/{id}` points to **missing `printReceipt`**. |
| `/returns/*` | Yes | No | None | Any auth user can create/complete/cancel/reverse any return by ID. |
| `/clinic/*` | Yes | No | Consultation/prescription delete/restore admin gates | Patient/visit pages and visit creation open to any auth user. |
| `/api/prescriptions/*` | Yes (nested) | No | None | Image read/write/download by ID; IDOR risk. |
| `/reports/*` | Yes | No | None | All reports and CSV/Excel exports open to any auth user. |
| `/settings/*` | Yes | No | Backup methods admin-only | Settings update open to any auth user; user/permission routes point to **missing methods**. |
| `/utilities/*` | Yes | No | Recycle Bin admin gates | Audit Log and System Health open to any auth user. |
| `/api/dashboard/metrics` | **No** | No | None | Public metrics endpoint. |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Guest | No | None | Registration is broken by the missing `username`. |
| `/up` | Public | No | None | Laravel health endpoint. |

### 6.2 Admin-protected actions (verified)

- Backup: `BackupController` every method.
- Recycle Bin: index/restore/permanent delete.
- Product: delete/archive/unarchive.
- Sale: delete.
- Purchase: delete.
- Payment: delete.
- Clinic: consultation/prescription delete/restore.

### 6.3 Sensitive routes with no permission check

- `PUT /settings` and `PUT /settings/business` — any authenticated user can change global settings.
- `GET /reports/*` and all export routes — any authenticated user.
- `GET /utilities/audit-log` — any authenticated user sees all audit logs.
- `GET /utilities/system-health` — any authenticated user sees database name, versions, environment, debug flag, storage.
- `POST /inventory/adjust` — any authenticated user can adjust stock.
- `POST /returns/*`, `POST /returns/{id}/complete`, `POST /returns/{id}/cancel`, `POST /returns/{id}/reverse` — any authenticated user.
- `GET /sales/{id}`, `GET /sales/{id}/print`, `GET /sales/{id}/pdf` — any authenticated user can view any sale.
- `GET /purchases/{id}`, `GET /purchases/{id}/print` — any authenticated user.
- `GET /inventory/product/{id}` and edit/update — any authenticated user.
- `GET/DELETE /prescription-images/{id}` and prescription image APIs — any authenticated user can access any image by ID.
- `GET /reports/share/{report}` and `GET /reports/share/download/{path}` — any authenticated user (and `download` is not implemented).

### 6.4 Broken or unimplemented routes [VERIFIED]

| Route | Target | Status |
| --- | --- | --- |
| `GET /contacts/{id}/edit` | `ContactController@edit` | Missing method → 500 |
| `POST /contacts/{id}/ledger` | `ContactController@ledger` | Missing method → 500 |
| `GET /payments/print/receipt/{id}` | `PaymentController@printReceipt` | Missing method (controller has `printPayment`) → 500 |
| `GET /reports/share/download/{path}` | `ReportShareController@download` | Missing method → 500 |
| `GET/POST/PUT /settings/users`, `/settings/permissions` | `SettingsController@users/storeUser/updateUser/permissions/updateUserPermissions` | Missing methods → 500 |
| Branding routes | `BrandingController` | Controller exists but has **no routes** |
| `/inventory/preview-packaging`, `/inventory/product-units`, `/inventory/measurement-options` | `ProductController@previewPackaging/productUnits/measurementOptions` | Methods exist but have **no routes** (frontend may call dead endpoints) |
| `POST /expenses/categories` | `ExpenseController@storeCategory` | Method exists but route is GET-only |

### 6.5 Route protection recommendation [RECOMMENDED]

M2 should introduce route groups rather than sprinkling checks:

- `company.context` — resolves context for every authenticated request.
- `company.required` — rejects/redirects when the user has no accessible company.
- `company.capability:pos|purchasing|expenses|inventory|clinic` — capability gate.
- `permission:...` — policy/permission gate for sensitive actions.
- Keep `profile`, `logout`, and the company-switch endpoint in a company-agnostic group.
- Add explicit authorization to settings, reports, exports, audit log, system health, and every show/print endpoint before operational scoping.

---

## 7. Company Membership Architecture

### 7.1 Relationships [VERIFIED]

- `Organization::companies()` — `hasMany(Company)`.
- `Organization::users()` — `belongsToMany(User)` via `organization_user`, with timestamps.
- `Company::organization()` — `belongsTo(Organization)`.
- `Company::users()` — `belongsToMany(User)` via `company_user`, with timestamps.
- `User::organizations()` — `belongsToMany(Organization)`.
- `User::companies()` — `belongsToMany(Company)`.

Pivots have unique composite keys and a `user_id` index. No role, status, default flag, or organization ID on the pivots.

### 7.2 Answers

| # | Question | Answer |
| --- | --- | --- |
| 1 | Can a user belong to multiple organizations? | **Yes.** `organization_user` supports many rows. |
| 2 | Can a user belong to multiple companies? | **Yes.** `company_user` supports many rows. |
| 3 | Can a company membership exist without organization membership? | **Yes.** The schema has no cross-pivot constraint. `MembershipTest::test_organization_and_company_memberships_are_independent` proves the two pivots are independent. |
| 4 | Does the schema enforce company/organization consistency? | **No.** Nothing verifies that the company's `organization_id` is an organization the user belongs to. |
| 5 | What happens when an organization becomes inactive? | **Nothing.** No global scope, middleware, relationship filter, or auth check uses `status`. Companies under it remain accessible. |
| 6 | What happens when a company becomes inactive? | **Nothing.** `Company::scopeActive()` exists but is unused. Relationships and queries still return it. |
| 7 | What happens when a user's company membership is revoked? | The Eloquent relationship stops returning it, but an already-stored session company ID is not revalidated unless M2 adds that check. Until then, there is no company scoping to exploit. |
| 8 | Are soft-deleted organizations/companies excluded from normal relationship queries? | Eloquent `SoftDeletes` excludes a soft-deleted **company** from `User::companies()` and a soft-deleted **organization** from `User::organizations()`. However, a company under a soft-deleted organization is **still returned** by `User::companies()` because the relationship does not join/filter the organization. Pivot rows remain. Raw `DB::table` queries in the backfill include soft-deleted rows unless filtered. |
| 9 | Is there an efficient way to query accessible active companies? | Not yet. The indexes support it: `company_user.user_id`, `companies(organization_id, status)`, `organizations.status`. A helper should query `User::companies()` with `status=active` and `whereHas('organization', active)` (including `deleted_at` null). |

### 7.3 Recommended enforcement rule [RECOMMENDED]

A user may operate in a company only when **all** of the following are true:

1. `company_user(company_id, user_id)` exists.
2. `organization_user(company.organization_id, user_id)` exists.
3. `companies.status = 'active'`.
4. `companies.deleted_at IS NULL`.
5. `organizations.status = 'active'`.
6. `organizations.deleted_at IS NULL`.
7. `users.active = 1`.
8. `users.deleted_at IS NULL`.

Company membership should be the operational gate; organization membership should be required for organization-level features and as a consistency check. Do not allow a company-only membership to bypass organization access.

### 7.4 Consistency options [UNRESOLVED]

| Option | Description | Trade-off |
| --- | --- | --- |
| **A. Application-level validation** (recommended for M2) | `CompanyContext` checks both pivots and statuses on every request. Tests enforce consistency. | Simple, no schema change; relies on every write path using the context. |
| **B. Denormalize `organization_id` into `company_user`** | Add `organization_id`, unique `(company_id, organization_id, user_id)`, composite FK to `companies(id, organization_id)`. | Stronger DB integrity; migration and write-path changes. |
| **C. Trigger/check constraint** | Enforce the join in the database. | Highest integrity; more complex MySQL migration and harder rollback. |

**Recommendation:** use **A** in M2, and consider **B** as a later hardening migration once the context and membership write paths are stable.

### 7.5 Inactive/soft-deleted semantics [RECOMMENDED]

- **Inactive** company/organization: selectable? No. Existing context should be cleared with a 403/redirect. Admins may still see them in management screens.
- **Soft-deleted** company/organization: never selectable; treat as absent.
- **Soft-deleted user**: no access; the session should be invalidated on the next request if possible.
- **Revoked membership**: clear the session company and fall back to another accessible company or the no-company page.

---

## 8. CompanyContext Recommendation

### 8.1 Shape [RECOMMENDED]

```php
namespace App\Domains\Company;

final class CompanyContext
{
    public function __construct(
        private ?Organization $organization = null,
        private ?Company $company = null,
    ) {}

    public function organization(): ?Organization;
    public function company(): ?Company;
    public function id(): ?int;
    public function hasCompany(): bool;
    public function requireCompany(): Company; // throws/aborts when absent
    public function accessibleCompanies(): Collection; // active + accessible only
    public function capabilities(): array; // future company/warehouse capabilities
    public function is(Company|int $company): bool;
}
```

- Bind as a **scoped** container instance (per request), not a static singleton:
  `$this->app->scoped(CompanyContext::class, fn () => new CompanyContext());`
- Resolve it in one middleware (`ResolveCompanyContext`) after `auth` and session start.
- Do not store it on `Auth::user()`, in a static property, or in a global variable. Under Octane, a scoped binding resets per request; a singleton would leak between users.
- Tests should resolve it through the container and use separate requests to prove isolation.

### 8.2 Resolution priority [RECOMMENDED]

1. **Explicit session** `active_company_id` — only if the user is a member, company active, organization active, user active.
2. **Durable user preference** `users.last_company_id` (if added) — same validation.
3. **Default membership** — a `company_user.is_default` flag (if added) or the user's oldest active membership.
4. **Single accessible company** — if exactly one, select it automatically.
5. **Deterministic fallback** — if multiple and no preference, select the lowest company ID (or first by organization then company name). Do not use a random or request-dependent order.
6. **No company** — context remains empty. Company-required routes redirect to a "no company access" page or return 403. Company-agnostic routes (profile, logout, switch list) remain usable.

**Never** accept a company ID from a query parameter, form field, `X-Company-Id` header, or client cookie as authorization. The switch endpoint receives a target ID, validates it, and then writes it to the server session.

### 8.3 Context lifecycle [RECOMMENDED]

- **HTTP request:** `ResolveCompanyContext` runs after `auth` and before controllers. It reads the session, validates, and populates the scoped context.
- **Login:** after `Auth::attempt` and session regeneration, resolve the default company and store `active_company_id` if exactly one/default exists. Do not resolve before authentication.
- **Logout:** `invalidate()` clears the session company; no extra cleanup needed.
- **Switch:** validated POST endpoint updates the session and redirects. Optionally regenerate the session ID.
- **Tests:** each request resolves a fresh scoped context. Do not share context between tests or between `actingAs` identities.

### 8.4 Context isolation [RECOMMENDED]

- Use `scoped()` binding, not `singleton()`.
- No static state.
- Do not cache `CompanyContext` on the request object beyond the request.
- If using Octane, verify the scoped binding is reset; Laravel's scoped instances are flushed per request.
- In tests, use `RefreshDatabase`, separate requests, and explicit `withSession()`; avoid asserting context from a previous test.

### 8.5 Background processing [RECOMMENDED]

- **Queued jobs:** every job that touches company data must receive a `companyId` in its constructor/payload. A `CompanyAware` job trait or middleware resolves the context before `handle()`. Fail fast if the company is missing, inactive, or deleted.
- **Scheduled tasks:** the backup scheduler (`backup:run --scheduled` every minute in `routes/console.php`) and future company reports must either iterate active companies or accept an explicit `--company=` option. Never run an implicit all-company write.
- **Console commands:** `cash:backfill`, `parties:reconcile`, `stock:reconcile`, and `invenos:reset-data` currently operate globally. They must gain explicit company scoping or be disabled for multi-company use. `invenos:reset-data` is especially dangerous: it force-deletes all business data across the installation.
- **Notifications:** include `company_id`; recipients must be filtered by membership.
- **Audit:** add `company_id`/`organization_id` to `audit_logs` when operational scoping begins.

### 8.6 Failure handling [RECOMMENDED]

| Situation | Behavior |
| --- | --- |
| User has no company membership | Company-required routes: 403 or redirect to `/no-company`; do not auto-create a company. |
| Company inactive | Clear session company; 403/redirect to switcher; do not silently fall back to another company without telling the user. |
| Organization inactive | Treat all its companies as inaccessible; 403/redirect. |
| Session has invalid/foreign company ID | Clear it; resolve the default accessible company; log a warning. Do not leak whether the company exists. |
| Membership revoked mid-session | Revalidate; clear; 403/redirect. |
| User attempts another company's record | 404 or 403 consistently; never render the record. |
| User is inactive/soft-deleted | Log out/invalidate session; 403. |
| No company exists at all (fresh install) | Show a setup/no-company page; do not fabricate context. |

### 8.7 Company switching endpoint [RECOMMENDED]

```
POST /company/switch
Body: company_id
Middleware: auth, company.context, CSRF
Validation:
  - company exists, not deleted
  - company.status = active
  - organization.status = active, not deleted
  - company_user exists
  - organization_user exists
  - user.active = 1, not deleted
Action:
  - session()->put('active_company_id', company.id)
  - optionally session()->regenerate()
  - optionally persist users.last_company_id
  - redirect back or to the dashboard
Failure:
  - 403 / validation error; do not change the session
```

The endpoint is a **write**, so it must be CSRF-protected and rate-limited if exposed broadly.

---

## 9. Inertia Architecture

### 9.1 Current shared props [VERIFIED]

`app/Http/Middleware/HandleInertiaRequests.php` shares:

```php
'auth' => ['user' => $request->user()],
'settings' => fn () => app(SettingService::class)->get(),
'flash' => ['success','error','warning','info'],
```

No `company`, `companies`, `organization`, `permissions`, or `capabilities` props. `resources/js/types/index.d.ts` defines `PageProps` with only `auth.user` and `flash`; its `User` type omits `role`, `username`, `active`, and company memberships.

The full Eloquent user is shared. `$hidden` removes `password` and `remember_token`, but the client receives the rest of the model, including `role`, `active`, `deleted_at`, and timestamps.

### 9.2 Frontend state [VERIFIED]

- `app.tsx` wraps the app in `AuthProvider` and `TransactionProvider`.
- `AuthProvider` is a **mock in-memory store**, not server props.
- `TransactionProvider` creates the frontend event bus/mock stores once per app mount.
- `Sidebar` reads `pageProps.auth.user` for name/role but renders all navigation items.
- `Header` hard-codes the brand `Invenos` and avatar `DA`.
- `BottomNav` has fixed items, no company selector.
- `SettingsLayout` has fixed sections and no permission checks.
- `Settings/Index.tsx` has fixed cards and no permission checks.
- `UsersList.tsx` and `Permissions.tsx` use the mock user/permission store.

### 9.3 Recommended shared props [RECOMMENDED]

```ts
interface OrganizationSummary { id: number; name: string; code: string; }
interface CompanySummary {
  id: number;
  name: string;
  code: string;
  status: 'active' | 'inactive';
  organization: OrganizationSummary;
  capabilities?: string[];
}

interface PageProps {
  auth: { user: SafeUser | null };
  company: CompanySummary | null;
  organization: OrganizationSummary | null;
  companies: CompanySummary[];       // accessible + active only
  permissions: Record<string, Record<string, boolean>>; // server-computed
  capabilities: string[];
  settings: Record<string, unknown>; // company-scoped later
  flash: FlashMessages;
}
```

Rules:

- `companies` must contain **only** companies the user can switch to (membership + both statuses). Do not send the full company table.
- `company` must be the server-resolved active company, never a client-selected object.
- `permissions` must be the effective server-computed set. Do not expose Spatie internals or all roles.
- `auth.user` should be a safe DTO (id, name, username, email, role, active, is_org_admin), not the full model.
- `settings` remains global in M2; do not pretend it is company-scoped until M3.
- `capabilities` is future-facing; keep it empty/absent until the capability model exists.

### 9.4 Integration points [RECOMMENDED]

| UI area | Integration |
| --- | --- |
| `Header.tsx` | Active company label/dropdown beside brand or user; replaces hard-coded `Invenos`/`DA`. |
| `Sidebar.tsx` | Company/organization label in the sidebar header; permission/capability filtering of nav. |
| `AppLayout.tsx` | Passes shared company props; keeps print pages free of the switcher. |
| `BottomNav.tsx` / mobile drawer | Company label and switch action in the "More" sheet or drawer header. |
| `SettingsLayout` | Company-scoped settings sections; permission-aware visibility. |
| `AuthContext` | Replace mock store with server `auth.user` + `permissions`; remove mock login methods. |
| `PermissionGuard` / `usePermission` | Read server permissions, not `data/users.ts`. |
| `PageProps` types | Add company/organization/permissions/capabilities. |
| POS (`SaleBill.tsx`) | Read products/customers from the active company; clear/namespace cart keys on switch. |

### 9.5 Error handling [RECOMMENDED]

- `403` from context/membership → Inertia error page or `AccessDenied` component with a "Choose another company" action.
- `419` (CSRF) → show a session-expired message and reload.
- `422` invalid switch → show validation error in the switcher; do not change the active company.
- No accessible company → dedicated `/no-company` page explaining the account has no active company membership.
- Inactive company/org → disable it in the switcher and explain why; do not silently hide a currently active but inactive company without notifying.

---

## 10. Company Switching UX Recommendation

### 10.1 Placement

- **Desktop:** a compact dropdown in `Header.tsx`, to the left of the user avatar. It shows the active company name and code, grouped by organization. This is the least disruptive place because the header already hosts global identity and quick actions.
- **Mobile:** the same control in the sidebar drawer header (below the brand) and an item in the `BottomNav` "More" sheet. Avoid adding a permanent fifth bottom-nav tab; space is tight.
- **Settings/Business:** show the active company/organization as read-only context and link to "Manage companies" for admins.

### 10.2 States

| User state | UX |
| --- | --- |
| One accessible company | Show a static company label; no dropdown arrow. Optionally show organization name. |
| Multiple companies | Dropdown grouped by organization; active company checkmarked; company code visible. |
| Many companies | Searchable command menu (existing shadcn/Radix dialog patterns) with keyboard navigation. |
| Inactive company | Shown only in admin management, not in the switcher. If the active company becomes inactive, show a blocking notice and force a switch. |
| Organization inactive | All its companies are hidden/disabled; show the organization as unavailable in admin views. |
| No company | `/no-company` page; no business navigation. |

### 10.3 Switching behavior

- **Unsaved form:** intercept the switch, show a confirmation dialog (`ConfirmDialog` / shadcn `Dialog`). If the user confirms, switch and navigate to the company dashboard (or reload the equivalent route if it exists in the target company).
- **POS cart:** the cart is stored in `sessionStorage` under `invenos-pos-cart`, `invenos-pos-discount`, `invenos-pos-customer`, and held sales under `invenos-pos-held`. These keys are **not company-scoped** and `invenos-pos-held` is not cleared by `bootstrapApplication()`. On switch:
  - Confirm that the current cart will be discarded or held.
  - Clear all four keys, or namespace them by company and restore only matching-company data.
  - Do not carry product IDs/customers from one company into another.
- **Company-specific route:** if the current URL contains a record ID from the old company, redirect to the dashboard or the equivalent list after switching. Do not attempt to keep the record open.
- **Persistence:** session-only for M2. Add a durable `last_company_id` preference only if users need it across logout/login; validate it every time.
- **Feedback:** show a success toast via the existing flash/toast system; use `useLifecycleAction`-style POST handling for the switch request.

### 10.4 Existing conventions to follow

- Header quick actions, sidebar collapsible sections, mobile `Sheet`, shadcn `Dialog`, `sonner` toasts, and `useFlashToasts`.
- `useLifecycleAction` already demonstrates the POST/redirect/error pattern; the switch action should follow the same server-flash-first approach.
- `AccessDenied` already exists for 403 states.
- Keep print pages free of the switcher; `app.tsx` already renders print pages without `AppLayout`.

---

## 11. Security Threat Model

| # | Threat | Impact | Current exposure | Category | Recommended mitigation |
| --- | --- | --- | --- | --- | --- |
| 1 | Forged `company_id` in switch request | Cross-company access | No switch exists | M2-introduced | Validate membership/status server-side; never trust the ID. |
| 2 | Tampered session `active_company_id` | Cross-company access | No company session key yet | M2-introduced | Revalidate every request; clear invalid values; never accept client company IDs. |
| 3 | Direct URL access to another company's record | Data disclosure/tampering | Existing IDOR on sales, purchases, products, returns, prescriptions, PDFs | Pre-existing → high after scoping | Route model binding + policies + company filter; 404 for non-members. |
| 4 | Unauthorized company switch | Access to a non-member company | No switch exists | M2-introduced | Membership + org membership + statuses + CSRF. |
| 5 | Stale membership in session | Continued access after revocation | No scoping yet; session not revalidated | M2-introduced | Revalidate membership on every request; session invalidation. |
| 6 | Inactive company access | Operational access to a disabled company | Status unused | M2-introduced | Reject inactive company/org; clear context. |
| 7 | Inactive organization access | Access via a child company | Status unused | M2-introduced | Reject companies under inactive orgs. |
| 8 | Inactive user login | Disabled employee can still use the app | `active` ignored at login | Pre-existing | Add `active=1` to auth attempt and a per-request check. |
| 9 | Frontend-only authorization | Any user can call unprotected endpoints | Mock AuthContext; routes auth-only | Pre-existing | Server middleware/policies; replace mock permissions. |
| 10 | Settings update by non-admin | Global configuration tampering | `PUT /settings` open to any auth user | Pre-existing | Admin/permission gate; company-scoped settings later. |
| 11 | Cross-company report/export leakage | Financial data disclosure | Reports/exports have no company filter | Future (after scoping) | Company-scoped report filters; explicit consolidated permission. |
| 12 | Background job context leakage | Job writes to wrong company | No jobs currently; commands are global | Future | `company_id` in job payload; context middleware; explicit command scoping. |
| 13 | Cached company-specific data | Wrong company sees another's settings/permissions | Global `app_settings`; Spatie cache global | Future | Company-keyed cache; clear on switch/settings update. |
| 14 | Static context leakage between requests | User sees another user's company | `BusinessContext` is static but unused | M2-introduced if copied | Use scoped container binding; no static state. |
| 15 | Missing company filters in future queries | Silent cross-company data | No operational scoping yet | Future | Global scope/policy + tests; code review checklist. |
| 16 | Public metrics endpoint | Unauthenticated exposure of sales/purchase metrics | `/api/dashboard/metrics` outside auth | Pre-existing | Put behind `auth` (and company context later). |
| 17 | Registration 500 / open registration | Account creation issues; potential unwanted users | `username` missing; guest route exposed | Pre-existing | Fix or disable registration; require org/company invitation. |
| 18 | Soft-deleted user retains memberships | Restored user regains access unexpectedly | Pivot rows remain on soft delete | M1-introduced | Decide restore semantics; clean memberships on delete or revalidate user status. |
| 19 | Company membership without org membership | Inconsistent access | Schema allows it | M1-introduced | Enforce both in `CompanyContext`; optionally denormalize org ID. |
| 20 | Soft-deleted organization leaves companies active | Access to orphaned companies | Soft delete does not cascade in app | M1-introduced | Treat org deleted as inaccessible; cascade/deactivate in admin flow. |
| 21 | Global destructive command | All-company data loss | `invenos:reset-data` force-deletes globally | Pre-existing → critical after scoping | Require `--company`, remove global mode, or disable in production. |
| 22 | POS cart crosses companies | Wrong products/customers submitted | `sessionStorage` keys are company-agnostic; held key not cleared | Future | Clear/namespace cart keys on switch; server validates product/company. |
| 23 | Report share temp files | Cross-user PDF access | `share` writes to system temp; `download` missing | Pre-existing | Company-scoped signed URLs; authenticate download; cleanup. |
| 24 | Session payload read from DB | Sensitive session values exposed | `SESSION_ENCRYPT=false` | Pre-existing | Enable session encryption or keep sensitive data out of session. |
| 25 | Spatie global roles vs company roles | Wrong permissions across companies | Teams disabled; no enforcement | Pre-existing | Decide company role model; do not mix global and company roles implicitly. |

### 11.1 M1-introduced risks

- Company membership without organization membership.
- Organization soft delete not cascading/deactivating companies.
- Pivot rows surviving user soft delete.
- Default `DEFAULT`/`MAIN` codes used by the backfill (must not become application identifiers).
- Backfill `down()` can hard-delete the default company/org; safe only while no operational data references them.

### 11.2 Existing installation-wide risks

- Auth-only routes; no permission middleware.
- Mock frontend auth/permissions.
- Inactive users can log in.
- Public metrics endpoint.
- IDOR on record show/print/download endpoints.
- Settings update open to any authenticated user.
- Expense deletion does not reverse the cash ledger.
- Missing controller methods behind live routes.
- Global settings/cache and global backup/reset commands.

### 11.3 Risks that appear only after operational company scoping

- Missing `company_id` filters in reports, ledgers, dashboards, and exports.
- Global unique invoice/return/expense/event keys.
- Global `contacts.current_balance`, `products.stock_quantity`, `financial_transactions` cash balance.
- Background jobs and console commands without company context.
- Company-agnostic caches.
- POS cart/session data crossing companies.
- Consolidated reports accidentally exposing all companies.

---

## 12. Testing Strategy

### 12.1 Current patterns [VERIFIED]

- Feature tests extend `Tests\TestCase`, use `RefreshDatabase`, and run against MySQL `invenos_testing` with `root/root` (`phpunit.xml`).
- Inertia assertions use `Inertia\Testing\AssertableInertia`.
- Authorization tests for backup use `actingAs` + `assertForbidden`.
- M1 tests live in `tests/Feature/Foundation/` and cover organization/company/membership/backfill/compatibility.
- Current full-suite baseline (from M1): **166 passed, 38 failed**; no Foundation failures.
- Pre-existing failures include: `UserFactory` missing `username` (Auth/Profile), stale auth tests posting `email` instead of `login`, unauthenticated Settings HTTP tests, report array-shape drift, soft-delete cascade expectation, missing domain directories, and broken registration.
- `MembershipTest::test_organization_and_company_memberships_are_independent` documents that company membership does not require organization membership.

### 12.2 Recommended M2 test matrix [RECOMMENDED]

| Area | Tests |
| --- | --- |
| CompanyContext initialization | Resolves from valid session; resolves single membership; deterministic fallback for multiple; empty when no membership. |
| Default company selection | Prefers valid session; then durable/default; then single company; then deterministic order. |
| Company switching | Valid switch updates session; invalid company rejected; other user's company rejected; inactive company/org rejected; CSRF enforced. |
| Membership validation | Company-only membership rejected if org membership required; duplicate membership prevented; revoked membership clears context. |
| Organization validation | Inactive org blocks all child companies; soft-deleted org blocks; cross-org company rejected. |
| Inactive company handling | Existing context cleared; 403/redirect; no silent fallback without notice. |
| Invalid session values | Non-integer, nonexistent, soft-deleted, foreign company ID → clear/fallback. |
| Context request isolation | Two sequential requests with different users/companies do not share context; scoped binding resets. |
| Inertia shared props | `company`, `companies`, `organization`, `permissions`, `capabilities` present and scoped; no foreign companies. |
| Single-company compatibility | Default company auto-selected; existing dashboard/POS/inventory/reports routes still work. |
| Multi-company user | User can switch; data source changes; company-specific pages use the active company. |
| Cross-company access rejection | Direct URL, route model binding, report/export, PDF/image download, return workflow. |
| Authorization | Salesman cannot settings/admin; company roles enforced; capability gates; route middleware. |
| Background context | Job with company ID resolves context; missing/inactive company fails; command `--company` works. |
| Cache isolation | Settings/permissions cached per company; switch uses correct cache; clear on update. |
| Session lifecycle | Login resolves default; logout clears; remember-me does not bypass validation; session regenerate on switch. |
| Audit | Company/organization recorded on access/switch/authorization failures (when audit columns exist). |

### 12.3 Recommended test files [RECOMMENDED]

```
tests/Feature/Company/CompanyContextTest.php
tests/Feature/Company/CompanySwitchTest.php
tests/Feature/Company/CompanyIsolationTest.php
tests/Feature/Company/CompanyAuthorizationTest.php
tests/Feature/Company/CompanyInertiaPropsTest.php
tests/Feature/Company/CompanyBackgroundContextTest.php
tests/Unit/Company/CompanyContextUnitTest.php
```

### 12.4 Test helpers [RECOMMENDED]

- `createOrganization()`, `createCompany($org)`, `createUser()`, `attachMembership($user, $company, $withOrg = true)`.
- `actingInCompany($user, $company)` → `actingAs` + `withSession(['active_company_id' => $company->id])`.
- `assertNoCompanyContext()` / `assertCompanyContext($company)`.
- Use `RefreshDatabase`; avoid direct static context; use separate requests for leakage tests.
- Keep `phpunit.xml` credentials in mind; do not change the test DB during M2 audit.

### 12.5 Handling existing failures [RECOMMENDED]

Do not hide the 38 pre-existing failures. Record the baseline before M2, then:

- Fix or quarantine only the tests directly blocking M2 (auth/factory/session assumptions).
- Do not "fix" report-shape assertions by changing production behavior unless the change is in scope.
- Add M2 tests that pass independently of the pre-existing failures.
- Report the before/after counts.

---

## 13. M1 Concerns Affecting M2

M1 matches its documentation in structure, but it is a foundation, not an authorization model.

| # | M1 concern | Impact on M2 | Recommendation |
| --- | --- | --- | --- |
| 1 | Company membership can exist without organization membership | A user could be granted a company but not its organization; policy ambiguity | Enforce both in `CompanyContext`; decide whether to backfill org memberships. |
| 2 | No role/status/default on membership pivots | No company-specific permissions or default company | Add `company_user.role` and/or `is_default` in M2, or use Spatie teams. |
| 3 | Organization soft delete does not deactivate companies | Companies remain accessible under a deleted org | Treat org deleted/inactive as inaccessible; optionally cascade in admin flow. |
| 4 | Inactive status is not enforced anywhere | Company/org `inactive` has no effect | Validate statuses on every context resolution. |
| 5 | `User::companies()` ignores organization status | A user sees companies of inactive orgs | Use a context query with `whereHas('organization', active)`. |
| 6 | Pivot rows survive user soft delete | Restored users regain memberships; deleted users leave orphan rows | Decide restore semantics; revalidate user status; optional cleanup. |
| 7 | Default `DEFAULT`/`MAIN` codes | Risk of application code treating them as permanent identifiers | Keep them migration-only; use IDs in application code. |
| 8 | Backfill `insertOrIgnore` silently ignores errors | Bad memberships could be hidden | Add a data-integrity command/test; verify every company_user has organization_user. |
| 9 | Backfill `down()` hard-deletes default records | Unsafe once operational data references companies | Documented; do not roll back after M3 scoping. |
| 10 | No default-company preference | Resolution order is undefined | Define deterministic priority; add `is_default`/`last_company_id` if needed. |
| 11 | M1 is uncommitted | M2 changes would mix with M1 in the working tree | Commit M1 before starting M2 implementation (outside this audit). |
| 12 | M1 tests use direct DB deletes in setUp | Fine for tests, not a production pattern | Keep test isolation; do not copy into app code. |

**No M1 correction is required before M2 design**, but items 1–5 should be resolved in the M2 implementation or a small M2 data-integrity migration.

---

## 14. Recommended M2 Implementation Sequence

### Phase 0 — Data and decisions

- Commit M1 first (separate action; not part of this audit).
- Audit the live `organization_user`/`company_user` data: find company memberships without organization memberships, companies with no members, and inactive/soft-deleted relationships.
- Decide: organization membership required? default company rule? company roles model? session-only or durable company preference?
- Add test helpers and a baseline test run.

### Phase 1 — CompanyContext core

- Add scoped `CompanyContext`.
- Add `ResolveCompanyContext` middleware after `auth`.
- Implement resolution priority and validation (membership, company/org status, user status).
- Do **not** scope operational queries yet.
- Unit/feature tests for resolution and isolation.

### Phase 2 — Session and switch endpoint

- Add `POST /company/switch` with CSRF and validation.
- Store `active_company_id` in session; optionally regenerate.
- Add `/no-company` response/page.
- Add tests for valid/invalid/inactive/foreign/revoked.
- Decide durable preference; if added, validate it.

### Phase 3 — Authorization integration

- Decide company role model:
  - **Option A (recommended):** `company_user.role` + policy mapping.
  - **Option B:** Spatie teams with `company_id`.
- Add policies/middleware for company-required routes and sensitive actions.
- Retain `users.role` as org-level legacy until migrated.
- Fix the pre-existing route authorization gaps that M2 will otherwise inherit (settings, reports, exports, audit log, system health, IDOR show/print).

### Phase 4 — Inertia and frontend context

- Share `company`, `companies`, `organization`, `permissions`, `capabilities`.
- Replace the mock `AuthContext` with server props.
- Add the company switcher to Header/mobile drawer.
- Filter navigation/settings by permissions/capabilities.
- Add dirty-form and POS-cart switch guards.
- Add no-company/403/419 UX.

### Phase 5 — Operational hardening (still no table scoping)

- Key settings/permission caches by company.
- Add `company_id`/`organization_id` to audit logs.
- Make background jobs/commands company-aware.
- Scope company-scoped settings/branding if in M2; otherwise document global settings.
- Add rate limiting and audit events for switch failures.

### Phase 6 — Verification and rollout

- Full test suite with before/after failure counts.
- Staging run with two companies and multiple users.
- Manual cross-company access attempts.
- Feature flag the switcher if needed.
- Document operational scoping as the **next** milestone.

**Do not** add `company_id` to sales, purchases, inventory, expenses, returns, products, contacts, or reports in M2.

---

## 15. Explicitly Deferred Work

- `company_id` on operational tables and their line items.
- Global Eloquent scopes for operational models.
- Company-scoped sales, purchases, expenses, returns, inventory, financial transactions, cash ledger, party balances, and reports.
- Company-scoped exports, PDFs, report share artifacts.
- Warehouse/location, stock balances, transfers, valuation by location.
- Company settings, pricing, product assortment, consolidated reporting.
- Full Spatie teams migration if Option A is chosen.
- Billing/subscriptions, commissions, stitching, production, manufacturing.
- Historical data repartitioning (do not rewrite existing records).
- Removal of `BusinessContext` (only after M2 proves `CompanyContext`).
- Background job retrofits for operational modules (M2 may add the pattern; M3 applies it).
- Per-company backup/restore (current backup is installation-wide).

---

## 16. File References

### M1 implementation

```
app/Models/Organization.php
app/Models/Company.php
app/Models/User.php
database/migrations/2026_11_02_000001_create_organizations_table.php
database/migrations/2026_11_02_000002_create_companies_table.php
database/migrations/2026_11_02_000003_create_organization_user_table.php
database/migrations/2026_11_02_000004_create_company_user_table.php
database/migrations/2026_11_02_000005_backfill_default_organization_and_company.php
tests/Feature/Foundation/OrganizationTest.php
tests/Feature/Foundation/CompanyTest.php
tests/Feature/Foundation/MembershipTest.php
tests/Feature/Foundation/DefaultFoundationBackfillTest.php
tests/Feature/Foundation/FoundationCompatibilityTest.php
docs/architecture/m1-organization-company-foundation.md
```

### Authentication and session

```
config/auth.php
config/session.php
bootstrap/app.php
routes/auth.php
app/Http/Controllers/Auth/AuthenticatedSessionController.php
app/Http/Controllers/Auth/RegisteredUserController.php
app/Http/Controllers/Auth/PasswordResetLinkController.php
app/Http/Controllers/Auth/NewPasswordController.php
app/Http/Controllers/Auth/ConfirmablePasswordController.php
app/Http/Controllers/Auth/PasswordController.php
app/Http/Requests/Auth/LoginRequest.php
app/Models/User.php
resources/js/Pages/Auth/Login.tsx
phpunit.xml
```

### Context and settings

```
app/Services/BusinessContext.php
app/Http/Middleware/HandleInertiaRequests.php
app/Domains/Settings/Services/SettingService.php
app/Domains/Settings/DTOs/UpdateSettingsData.php
app/Http/Controllers/SettingsController.php
app/Domains/Branding/Services/BrandingService.php
app/Http/Controllers/BrandingController.php
```

### Authorization and route surface

```
app/Providers/AppServiceProvider.php
app/Providers/LifecycleServiceProvider.php
app/Services/Lifecycle/RecordLifecycleService.php
app/Services/Lifecycle/AuditService.php
app/Policies/Lifecycle/ContactPolicy.php
app/Policies/Lifecycle/ProductPolicy.php
app/Policies/Lifecycle/SalePolicy.php
app/Policies/Lifecycle/PurchasePolicy.php
app/Policies/Lifecycle/ConsultationPolicy.php
app/Policies/Lifecycle/PrescriptionPolicy.php
routes/web.php
config/permission.php
database/seeders/DatabaseSeeder.php
database/migrations/2026_07_25_194957_create_permission_tables.php
app/Http/Controllers/*.php
```

### Frontend

```
resources/js/app.tsx
resources/js/layouts/AppLayout.tsx
resources/js/layouts/Header.tsx
resources/js/layouts/Sidebar.tsx
resources/js/layouts/BottomNav.tsx
resources/js/features/auth/AuthContext.tsx
resources/js/features/auth/PermissionGuard.tsx
resources/js/features/auth/AccessDenied.tsx
resources/js/features/shared/use-flash-toasts.ts
resources/js/features/shared/use-lifecycle-action.ts
resources/js/features/transactions/TransactionContext.tsx
resources/js/application/bootstrap.ts
resources/js/data/users.ts
resources/js/data/dashboard.ts
resources/js/types/index.d.ts
resources/js/types/global.d.ts
resources/js/Pages/Auth/Login.tsx
resources/js/Pages/settings/Index.tsx
resources/js/Pages/settings/Business.tsx
resources/js/Pages/settings/UsersList.tsx
resources/js/Pages/settings/Permissions.tsx
resources/js/Pages/settings/components/SettingsComponents.tsx
resources/js/Pages/pos/SaleBill.tsx
```

### Background and console

```
routes/console.php
config/queue.php
app/Console/Commands/BackupRunCommand.php
app/Console/Commands/BackupRecoverCommand.php
app/Console/Commands/BackupStatusCommand.php
app/Console/Commands/CashBackfillCommand.php
app/Console/Commands/PartiesReconcileCommand.php
app/Console/Commands/StockReconcileCommand.php
app/Console/Commands/ResetBusinessData.php
app/Domains/Backup/Services/BackupService.php
app/Domains/Backup/Services/DatabaseExporter.php
```

### Tests and evidence

```
tests/Feature/Auth/AuthenticationTest.php
tests/Feature/Backup/BackupHttpTest.php
tests/Feature/Settings/SettingsTest.php
tests/Feature/Foundation/*.php
tests/TestCase.php
phpunit.xml
```

---

## Appendix — Verification Notes

- This audit did not modify application code, migrations, routes, middleware, permissions, or M1 files. The only file created is this report.
- M1's uncommitted working tree was inspected as-is and preserved.
- No database migrations were executed during this audit. The M1 implementation was previously verified against `invenos_testing`; the development database was not modified.
- The repository's graphify output predates some M1 work; source files were treated as ground truth.
- Route/controller mismatches and pre-existing test failures were recorded as technical debt, not fixed.
- The 38 full-suite failures recorded in the M1 document remain pre-existing and outside the Foundation suite.
