# Phase 4 — Identity Architecture Decision (Staff Foundation)

**Status:** decision documented before any schema or code change, as required.
**Date:** 2026-12-17
**Scope:** how Invenos represents people across Users, Contacts and Staff without duplicate identities.

---

## 1. Current identity inventory

| Identity | Table | Purpose | Has login? | Company-scoped? |
|---|---|---|---|---|
| Login account | `users` | Anyone who can authenticate | Yes | No (membership via pivots) |
| Organization membership | `organization_user` | Tenant-level role/status | via user | Organization |
| Company membership | `company_user` | Role, status, permission overrides, discount cap | via user | Company |
| Commercial party | `contacts` | Customers, suppliers, vendors, referrers, insurance, and an unused `employee` role | No | Company |
| Platform administrator | `platform_admins` | Installation administration | via user | No |

People-related references already in use: `sales.salesman_id`, `sales.cashier_id`, `financial_transactions.collected_by_id`, `commission_rules.user_id`, `commission_calculations.user_id`, `stitching_orders.tailor_id`, `warehouse_*.*_by`.

## 2. Requirements

1. A login-enabled employee (Salman) keeps one `users` account plus a company membership.
2. An external master (Ali) and a production assignee (Ahmed) may never log in: no fake accounts.
3. The same human must not be filed twice across the three areas.
4. One person may hold several business roles (customer + supplier, employee + contact for a loan, assignee + master is *not* assumed).
5. Financial attribution must be possible for future staff ledger, advances, commission and payroll.
6. Attendance and payroll must later attach to the same staff identity.
7. Existing stitching tailor assignment, salesman attribution and commission must keep working.

## 3. Options considered

**Option A — Users only, with "shadow" users for workers.**
Rejected: it creates login identities for people who never log in, pollutes user administration, and makes inactive accounts indistinguishable from former staff.

**Option B — Contacts only, reusing the `employee` role.**
Rejected: Contacts are commercial parties. Login and permissions must stay on `users`/`company_user`. It would also conflate a supplier who is paid with an employee, and the existing `employee` contact role is already unused and untrusted.

**Option C — Contacts for commercial parties, Users for logins, and a dedicated `staff_profiles` workforce record that links to either or both.**
Chosen.

**Option D — Staff as a role on `company_user` only.**
Rejected: external workers have no user account, so they could not exist. Extending `company_user` to non-users would turn a membership pivot into a person table.

## 4. Decision

Introduce a company-scoped **`staff_profiles`** table as the single workforce identity:

- `company_id` (required) — a person is staff of a company; the same human can be staff in two companies with two profiles (correct: employment is company-specific).
- `user_id` (nullable) — set for login-enabled staff. Unique per company when not null.
- `contact_id` (nullable) — set when the staff member also has a commercial relationship that must reuse the contact ledger. Unique per company when not null.
- `category` — `employee`, `worker`, `master`, `assignee`, `other`.
- `relationship` — `internal` or `external`.
- Profile fields: display name, designation, phone, email, CNIC, joined/left dates, status (`active`, `inactive`, `left`), notes, created_by.
- Soft deletes for history preservation.

**Linking strategy:** when a human already exists as both a User and a Contact, **one** staff profile references both (`user_id` and `contact_id` on the same row). Two profiles are never created for one human in one company; the unique keys on each nullable column enforce it. Where a human exists only as a Contact or only as a User, the other column stays null.

**Do not** create a Contact automatically for staff, and do not create a User automatically for workers.

## 5. Effects on existing modules

| Module | Effect |
|---|---|
| Users / company employees | Unchanged; staff profiles reference them. |
| Contacts | Unchanged; the unused `employee` role is not adopted. |
| Sales attribution | Unchanged (`salesman_id`, `cashier_id` stay user FKs). |
| Commissions | Unchanged (`user_id`); a staff profile can be the UI grouping later. |
| Stitching | Unchanged (`tailor_id` is a user); external masters are staff profiles, and assigning them to orders is a later decision. |
| Financial ledger | Unchanged in Phase 4. Phase 5 decides whether `financial_transactions` gains `staff_profile_id` (recommended) rather than forcing staff into `contact_id`. |
| Attendance / payroll | Future tables key on `staff_profiles.id`, not on contacts. |

## 6. Migration strategy

- One additive migration: `staff_profiles` only. No changes to `users`, `contacts`, `company_user` or existing financial tables.
- No backfill is required for Phase 4 functionality. An optional, idempotent backfill can create one profile per active `company_user` membership later (off by default).
- Rollback: drop the new table only; no existing data is touched.

## 7. Risks

- A human could be entered twice if staff are created once as a User profile and once as a Contact-linked profile. Mitigation: unique keys plus a UI that searches existing Users and Contacts before creating.
- Cross-company leakage: every query must go through the company global scope / `forCompany`.
- Contact soft-deletion must not silently orphan a staff profile: `contact_id` uses `nullOnDelete` semantics only on hard delete; soft delete keeps the link and the UI shows the contact as archived.
- Payroll recognition rules are still a business decision and are not encoded here.

## 8. Decisions still required from the business

1. Should external masters/assignees also be Contacts (to reuse the existing party ledger for advances), or only Staff?
2. Is salary an expense when earned, when paid, or both (accrual vs cash)?
3. Can one person be staff of two companies of the same organization, and should the UI show them once or per company?
4. Are owner withdrawals handled as a staff category or a separate owner equity area?
5. Attendance rules (shifts, overtime, holidays) and payroll deductions.

---

## 9. Completion report

- **Implemented:** the `staff_profiles` table, `StaffProfile` model, `StaffService`, `StaffProfileRequest`, `StaffController`, `/staff` routes, `staff.view`/`staff.manage` permissions, the Staff navigation section and the Staff screen, plus six tests.
- **Database:** one additive table; nothing else changed.
- **Verification:** Staff suite 6/6; full PHP suite 1119 tests with 1113 passed and only the documented baseline failures; TypeScript clean.
- **Known limitations:** no attendance, payroll or staff ledger yet; no user→staff backfill; edit happens in the list dialog.
- **Security:** company-scoped queries, active-membership check for user links, 404 for foreign contacts, 403 for salesmen, cross-company edit blocked.
- **Git:** branch `variation/clothing-erp`, HEAD `661100d`, no commit made.
- **Next:** Phase 5 (staff ledger) once the decisions in section 8 are answered; the ledger can start with advances, production compensation and commission payouts using `financial_transactions.source_type` while keeping salary recognition explicit.
