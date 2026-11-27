# User Management, Roles, Permissions, Sales Attribution & Commissions

**Status:** Implemented.

---

## 1. Roles

| Role | Where | Notes |
| --- | --- | --- |
| **Super Admin** | `platform_admins` table | Global administration. `users.role` is retained only for display/back-compat. |
| **Admin** | `company_user.role = admin` | Company administration, employees, commissions. No automatic platform access. |
| **Salesman** | `company_user.role = salesman` | Operational employee; capabilities from the Salesman profile + overrides. |

Legacy aliases: `manager` maps to the Admin profile, `cashier` maps to the Salesman profile. The migration `2026_11_27_000003` converts `manager → admin` and `cashier → salesman`.

### Protected primary Super Admin
- `platform_admins(user_id unique, is_primary, primary_slot generated, created_by)`.
- `primary_slot` is a stored generated column (1 for the primary, NULL otherwise) with a unique index, so at most one primary can exist.
- The primary cannot be removed/demoted/deactivated through the web UI (`PlatformAdminController::destroy`), and `platform:ensure-primary-admin` is used for install/recovery.
- `platform:ensure-primary-admin [--email=] [--user=]` is idempotent; env `PRIMARY_ADMIN_EMAIL` configures the target.

## 2. Company employees

`company_user` gained `status, invited_at, joined_at, suspended_at, revoked_at, permission_overrides (json), max_discount_pct`. Existing rows were backfilled as active.

Routes (company-scoped, `company.permission:employees,manage`):
- `GET/POST /company/employees`, `PUT/DELETE /company/employees/{user}`
- `GET/PUT /company/employees/{user}/capabilities`

Behavior:
- Invitations reuse the existing invitation table (company_id + company_role); acceptance creates organization + company membership.
- Suspension/revocation is checked in `CompanyResolver::accessibleCompanies` and `AuthorizationService::companyAllows`.
- Last-admin protection prevents removing the final active company administrator.
- Cross-company employee ids return 404.

## 3. Permissions

`PermissionCatalog::companyPermissions()` remains the single capability list (grouped `module.action`). `CompanyRolePermissionMap` now provides:
- `canonicalPermissions(CompanyRole)` — Admin = full set; Salesman = operational subset.
- `applyOverrides(canonical, overrides)` — per-membership overrides.
- `nestedMap(canonical)` — the Inertia `permissions` structure.

Effective permissions = role profile ∪ `company_user.permission_overrides`, resolved server-side in `AuthorizationService::companyPermissions()` and exposed to the frontend via the `permissions` and `capabilities` Inertia props. `discountLimit` is shared too.

New capabilities include `sales.view_own`, `sales.view_all`, `products.view_cost`, `purchases.view_cost`, `contacts.view_balance`, `reports.view_financial`, `employees.manage`, `commissions.manage`, `commissions.payout`, `commissions.view`.

### Discount limits
`company_user.max_discount_pct` is enforced in `SaleService::create()` for both the overall discount and per-line `discount_pct`; the server ignores any limit supplied by the browser.

### Own vs all sales
`SaleService::search()` and `get()` scope to the viewer's `salesman_id`/`cashier_id` unless the user has `sales.view_all`. A salesman cannot read another employee's sale by id (404).

## 4. Sales attribution

Nullable FKs added: `sales.salesman_id`, `sales.cashier_id`, `financial_transactions.collected_by_id`.

- `SaleService::create()` derives `cashier_id` and `created_by` from the authenticated user and never trusts client `created_by`.
- `salesman_id` defaults to the actor; an administrator (needs `sales.view_all` or `employees.manage`) may credit another active company employee. Invalid/foreign employees are rejected.
- Payments record `collected_by_id` from the authenticated collector.
- Historical `sales.created_by` is backfilled to `salesman_id` only on an exact username match; otherwise it remains null.
- POS shows a "credit this sale to" selector only for users who may reassign (`canAssignSalesman`).

## 5. Commissions

Tables: `commission_rules`, `commission_calculations`, `commission_entries`, `commission_adjustments` (all company-scoped).

- Rules: `rate_type` percentage|fixed, `rate`, `starts_on`, `ends_on`, `is_active`. Overlapping rules for the same employee are rejected. The rate is snapshotted into entries.
- Basis: net eligible sale value = `grand_total − return_total`; sale must be attributed to the employee (`salesman_id`), within the period.
- Lifecycle: `draft → approved → paid`, `void`. Calculation never auto-pays. If the company requires approval, paying a draft is rejected.
- Duplicate prevention: a sale can appear in only one non-void calculation (preview excludes allocated sales; `(calculation_id, sale_id, entry_type)` unique).
- Paid calculations are immutable; corrections are signed `commission_adjustments` (duplicate reason+sale per calculation rejected).
- Isolation: every query goes through `company_id`; cross-company employees/calculations are inaccessible.

Routes (company-scoped, `company.permission:commissions,manage`; payout additionally `commissions.payout`):
`/company/commissions`, `/calculator`, `/preview`, `/{id}`, `/{id}/approve`, `/{id}/void`, `/{id}/adjust`, `/{id}/pay`, `/company/commission-rules`, `/company/commission-settings`.

## 6. Frontend

- Company Settings area: Employees, Employee Capabilities, Commissions (history), Commission Rules, Commission Settings.
- Platform workspace System section: Companies, Users, Super admins (plus existing Businesses / System health).
- Pages under `resources/js/Pages/Company/*`, `Company/Commissions/*`, `Platform/*`.
- Sidebar shows Employees/Commissions only with `employees.manage` / `commissions.manage`.
- POS salesman selector.

## 7. Deployment

Existing installation:

```
php artisan migrate --force
php artisan platform:ensure-primary-admin        # optional; seeds/repairs the primary
php artisan config:clear
```

Migration order note: `2026_11_27_000003` rewrites legacy company roles; run migrations before starting the app. Historical sales/payments/returns are preserved; new columns are nullable.

## 8. Tests

Added: `tests/Feature/Platform/PlatformAdminTest.php`, `tests/Feature/Company/EmployeeManagementTest.php`, `EmployeeCapabilityTest.php`, `tests/Feature/Sales/SalesAttributionTest.php`, `tests/Feature/Commission/CommissionTest.php`.

Existing authorization/company/settings/organization tests updated for the Admin/Salesman profiles.

## 9. Known limitations

- Returns do not automatically create commission adjustments; they are reflected in the next calculation (net of returns) and, after payout, recorded manually as adjustments.
- Commission calculator shows eligible sales and totals; previously-calculated/outstanding summaries are derived from history rather than displayed inline per run.
- Primary admin recovery is console-only by design (no HTTP endpoint).
