# Invenos — Staff, Attendance & Payroll UX Simplification Audit

**Type:** inspection-only audit. No source, migration, route, permission or data change was made.
**Date:** 2026-12-18
**Branch:** `variation/clothing-erp` · **HEAD:** `661100d`
**Evidence method:** React/Inertia page inspection plus Laravel controller/service/model trace. **No browser session was available**, so behaviour is not browser-verified and screenshots are deliberately not provided. Every claim below is `[S]` (source-confirmed); nothing is `[B]` (browser-confirmed).

---

## A. Current System Map

```
ORGANIZATION (tenant)
 └── COMPANY (operating entity / "outlet")
      ├── users ─────────────── login identity (global table, no tenant column)
      │    ├── organization_user (role, status, joined/suspended/revoked)
      │    └── company_user     (role Admin/Salesman, status, permission_overrides,
      │                          max_discount_pct)
      ├── contacts ──────────── commercial party (roles json: customer/supplier/
      │                          vendor/referrer/insurance/employee)
      ├── staff_profiles ────── workforce identity (company-scoped)
      │    ├── user_id    → users      (optional login link, unique per company)
      │    ├── contact_id → contacts   (optional commercial link, unique per company)
      │    ├── category (employee/worker/master/assignee/other)
      │    ├── relationship (internal/external)
      │    ├── staff_code, designation, phone, email, cnic, joined_on, left_on,
      │    │   status, notes
      │    ├── staff_salary_structures (monthly_salary, effective_from)
      │    ├── staff_attendance        (one row per person per day)
      │    └── staff_ledger_entries    (staff subledger)
      │         ├── entry_type: salary | production | commission | advance |
      │         │              reimbursement | other
      │         ├── kind:       earned | paid | advance | returned | reversal
      │         ├── direction:  credit (business owes staff) | debit (staff owes business)
      │         ├── amount, date, description, reference_type/id, event_key
      │         └── financial_transaction_id → financial_transactions (cash side)
      ├── payroll_runs ──────── period, status draft/approved/paid/void
      │    └── payroll_items ── staff, monthly salary, earned, adjustments,
      │                         deductions, net, paid, staff_earned_entry_id,
      │                         staff_paid_entry_id, status
      ├── financial_transactions ── single cash ledger (contact_id nullable)
      ├── expenses ──────────── general operating expenses (soft-deleted)
      └── commission_* ──────── SALES commission per USER (different concept
                                from staff/assignee commission)
```

### Identity facts that the UI should not force the user to learn
- One staff profile per company is allowed per user and per contact (unique indexes). A user may have profiles in several companies (same human, different companies).
- `staff_profiles.contact_id` is **identity only** for the ledger: staff cash rows use `contact_id = null` and `source_type = 'staff'`; the contact party ledger does not see staff settlements.
- `staff_profiles.user_id` grants nothing by itself: access comes from `company_user` membership + permissions, resolved by `CompanyContext`.
- The `contacts.employee` role exists in validation and the badge map but is used by nothing.

---

## B. Current UX Inventory

| # | Page | Route | Inertia component | Controller / service | Main models | Actions | Fields |
|---|---|---|---|---|---|---|---|
| 1 | Staff list | `GET /staff` | `Staff/Index` (main shell) | `StaffController@index` / `StaffService::search` | `StaffProfile`, `User`, `Contact` | search, category/status filter, create (dialog), edit (dialog), open ledger, paginate | name, phone/email/staff_code, category, relationship, linked identity, designation, status |
| 2 | Add / edit staff | dialog on `/staff` | same | `StaffController@store/update` / `StaffProfileRequest`, `StaffService` | `StaffProfile`, `User`, `Contact` | create, update | name, designation, category, relationship, phone, email, link login user, link contact, joined on, status, notes (`cnic`, `left_on`, `staff_code` exist in backend but have no input) |
| 3 | Staff profile | **does not exist** | — | — | — | — | The only detail page is the ledger (`/staff/{id}`) |
| 4 | Staff ledger | `GET /staff/{staff}` | `Staff/Show` | `StaffController@show` / `StaffLedgerService` | `StaffProfile`, `StaffLedgerEntry`, `FinancialTransaction` | date filter, record entry, reverse entry | header identity, 4 top cards (Net Balance, Payable, Advance Receivable, Entries), 6 type cards (Salary, Production, Commission, Advance, Reimbursement, Other × earned/paid/outstanding), entry form, statement table |
| 5 | Record ledger entry | form on `/staff/{staff}` | `Staff/Show` | `StaffController@storeEntry` | `StaffLedgerEntry`, `FinancialTransaction` | post entry | Type, Kind, Amount, Date, Method, Reference, Description |
| 6 | Attendance | `GET/POST /staff/attendance` | `Staff/Attendance` | `Staff\AttendanceController` / `AttendanceService` | `StaffAttendance`, `StaffProfile` | date load, mark all present, per-row status/time/notes, save | status (present/absent/leave/half_day/holiday), check in, check out, notes |
| 7 | Payroll | `GET /staff/payroll` | `Staff/Payroll` | `Staff\PayrollController` / `PayrollService` | `PayrollRun`, `PayrollItem`, `StaffSalaryStructure` | set salary, create run, approve run, pay run (cash) | salary: staff, monthly salary, effective date; run: period start/end; table: period, status, staff count, earned, paid |
| 8 | Settings → Employees | `GET /company/employees` | `Company/Employees` | `CompanyEmployeeController`, `UserProvisioningService` | `User`, `company_user`, `CommissionRule` | add account, inline role, suspend/activate, set password, remove, open capabilities | name, email, username, role; table: employee, role, status, discount, commission rules |
| 9 | Capabilities | `GET /company/employees/{user}/capabilities` | `Company/EmployeeCapabilities` | `EmployeeCapabilityController` | `company_user` (overrides, max discount) | toggle permissions, set discount limit, save | grouped permission checkboxes, discount limit |
| 10 | Contacts | `/contacts`, `/contacts/create`, `/contacts/{id}` | `contacts/*` | `ContactController` / `ContactService` | `Contact` | create/edit/delete, ledger on detail | roles (customer, supplier, employee, vendor, referrer, insurance), phone, email, CNIC, address, opening balance |
| 11 | Sales commission | `/company/commissions`, `/company/commission-rules`, `/company/commissions/mine` | `Company/Commissions/*` | `CommissionController`, `CommissionService` | `CommissionRule`, `CommissionCalculation`, `CommissionEntry`, `CommissionAdjustment` | calculate, approve, adjust, pay, void, rules | per-user sales commission |

### Duplicated experiences observed
- **Two people directories:** Staff (`staff_profiles`) and Settings → Employees (`users` + `company_user`). The same human can appear in both, and neither screen links to the other.
- **Two "commission" concepts:** sales commission (Commission module, per user) and assignee/work commission (Staff ledger / stitching production). The word is identical; the domains are not.
- **Two employee concepts in Contacts:** `contacts.employee` role (unused) and Staff/Users.
- **Staff detail vs ledger:** `/staff/{id}` is only the ledger; there is no profile screen, so identity editing happens back in the list dialog.
- **Attendance month summary** exists in `AttendanceService::monthSummary()` but is not exposed anywhere in the UI.

---

## C. Problems and Redundancies

### C1. Unnecessary / redundant fields
| Field | Evidence | Verdict |
|---|---|---|
| `category` (employee/worker/master/assignee/other) | Used only for filtering/display in `StaffService::search` and `Staff/Index`. No permission, payroll, attendance, report or commission logic reads it. | Keep as a **free-form "Type of work" or drop from the primary form**; it is not load-bearing. |
| `relationship` (internal/external) | Same: only stored/displayed. Nothing branches on it. | **Derive** from "has login account" (and show as a read-only badge); no manual field. |
| `designation` | Display/search only. | **Keep** as the single human-readable role ("Tailor", "Cashier", "Master"). |
| `staff_code` ("External ID") | Search/display only; no input in the form. Not used by any workflow. | Either expose as optional "Staff code" or remove from search/table. Currently invisible but searchable. |
| `left_on`, `cnic` | Accepted and persisted, never shown or used. | Keep in DB for later HR use; **not in the primary form** until needed. |
| `contact_id` | Identity link only; staff cash is not in the party ledger. | **Hide from the form**; link automatically when unambiguous (see G). |
| `status` | Real dependency: payroll generation, attendance roster and production staff options filter on `active`. | **Keep** (Active/Inactive). |
| `joined_on` | Display only. | Optional "Details" field. |
| `notes` | Display only. | Keep under "More details". |

### C2. Duplicate screens
- Staff list vs Settings → Employees (both manage people; different identity tables).
- Staff ledger vs Payroll (salary history appears in both; runs and manual entries can both move salary).
- Contacts employee role vs Staff.

### C3. Confusing terminology
- **"Production"** is used for: staff labour/job work (`entry_type=production`), stitching order workflow status (`production_status`), the internal stitching job page ("Production & cost"), and warehouse manufacturing (`warehouse.production`, which is genuinely production).
- **"Commission"** is used for sales commission and for assignee/work commission.
- **"Relationship"**, **"Category"**, **"Link login user"**, **"Link contact"** are internal-model vocabulary exposed to the shopkeeper.
- **"Net Balance"** has no sign explanation; a negative value means the staff member owes the business.
- **"Earned / Paid / Advance / Returned"** (Kind) is accounting vocabulary combined with a second classification (Type).

### C4. Unnecessary workflows
- Setting salary requires navigating to a separate Payroll page; a staff profile has no salary summary.
- Paying a salary partially requires either a payroll run (which pays the whole net) or a manual ledger entry that bypasses the payroll item.
- Payroll runs have no detail screen: the user cannot see which staff are in a run before approving it or inspect an item.
- Held/duplicate entry risk: Type and Kind are independent selects, so impossible combinations are accepted (e.g., Salary + Advance, Commission + Returned).

### C5. Backend dependencies (must not be removed blindly)
- `staff_profiles.status` → payroll run generation, attendance roster, production assignment lists.
- `staff_profiles.user_id`/`contact_id` → unique identity constraints only (not permissions).
- `staff_ledger_entries.entry_type` values are persisted and are read by `StaffLedgerService::expenseBetween` (salary/production/commission earned) which feeds P&L. Renaming the stored values is a data migration; renaming the *labels* is safe.
- `payroll_items.staff_earned_entry_id` / `staff_paid_entry_id` → salary history and reversal traceability.
- `payroll_runs.status` → guards against double approval/payment.
- `company_user.permission_overrides` / `max_discount_pct` → real authorization and discount enforcement.

### C6. Financial integrity risks
- `StaffLedgerService::record()` accepts any `entry_type × kind` combination. The form allows a "Salary + Advance" or "Commission + Returned" entry, which misclassifies financial history while still balancing.
- A staff member can be saved with an empty `display_name` when no user/contact is linked (request allows nullable; the derivation can return `''`).
- Payroll `payRun()` pays every item in full; there is no partial salary payment, so the intended "December paid 30,000 of 50,000" workflow is only possible through a parallel manual entry and the payroll item then disagrees.
- Two commission domains can both pay the same person without a shared view.

### C7. Permission / security concerns
- Staff management and login-account management are in different places with different permission gates (`staff.manage` vs `employees.manage`).
- `Company/EmployeeCapabilities` groups and labels do not include the newer `staff.*` or `audit.*` permissions, so they appear under "Other" with raw keys.
- The Staff screen lists every company contact in the "Link contact" dropdown (data volume and accidental linkage risk).

### C8. Valid functionality that should remain
- Attendance recording (simple, company-scoped, no auto-deductions).
- Staff ledger with earned vs paid vs advance distinction and reversal.
- Payroll runs as a bulk monthly mechanism with earned-then-paid posting.
- Company membership, roles, overrides and discount limit.
- Contacts for customers/suppliers.
- Sales commission module.

---

## D. Proposed Simplified UX

### D1. Staff list (`/staff`)
Order: search → filters (Status, Type of work) → primary action **Add person** → table.
Columns: **Name** (phone below), **Work** (designation), **Login** (Yes/No badge), **Salary** (monthly, if any), **Owed to them / They owe** (from ledger), **Status**, actions **Open** / **Edit**.
Remove from the table: category, relationship, contact-link column. Keep a filter for type of work only if the field is retained.

### D2. Add / edit person (single dialog or page)
Order:
1. **Name** (required)
2. **Phone** (optional), **Email** (optional)
3. **What do they do?** (designation, e.g. Tailor, Cashier, Master)
4. **Work type** (optional: Employee / Worker / Master / Assignee / Other) — only if retained
5. **Salary** (optional monthly amount + effective date) with helper "Leave empty for people paid per job."
6. **Login access**
   - Checkbox: **Create a login account for this person**
   - Unchecked: nothing else.
   - Checked: radio **Link an existing account** (select active company users not already linked to another staff profile) or **Create a new account** (name prefilled, email, username optional, role Admin/Salesman).
7. **Details (collapsible):** joined on, status, notes.

Remove from the form: relationship, link contact, staff code, CNIC, left on. Internal/external becomes a derived badge ("Has login" / "No login").

### D3. Staff profile (`/staff/{id}`)
New tabbed or sectioned page:
- Header: name, designation, phone, badges (Has login / Contact linked), status, salary.
- Tabs/sections: **Summary** (salary, last payment, outstanding, advance), **Ledger**, **Attendance** (this month), **Access** (only if linked user: role, permissions link, password reset), **Details/Edit**.
- The current page is only the ledger; this gives the missing profile home.

### D4. Staff ledger
- Top cards: **Salary due**, **Work/Labour due**, **Commission due**, **Advance outstanding**, **Total paid this period**, **Net balance** with an explicit sentence: "Positive = the business owes them; negative = they owe the business."
- Collapse the six type cards into one compact table (type, earned, paid, outstanding) shown by default only for types with activity.
- Statement table unchanged (date, type, description, reference, debit, credit, running balance, reverse).

### D5. Record entry (action-first)
Replace Type + Kind with one **"What do you want to record?"** select:

| Action | Stored type | Stored kind | Effect |
|---|---|---|---|
| Salary earned | salary | earned | + payable |
| Pay salary | salary | paid | cash out |
| Give advance | advance | advance | cash out, staff owes |
| Money returned | advance | returned | cash in |
| Work / labour earned | production (label "Labour") | earned | + payable |
| Pay work / labour | production | paid | cash out |
| Commission earned | commission | earned | + payable |
| Pay commission | commission | paid | cash out |
| Expense reimbursement | reimbursement | earned | + payable |
| Other adjustment | other | earned | + payable (reason required) |

Conditional fields: Amount, Date, Description (required), Method (cash actions only), Reference (under "Optional details"). This keeps every accounting distinction while removing the invalid combinations.

### D6. Payroll
Recommended: **retain runs but simplify, and add a per-person salary card** (option 2 + 3 hybrid).
- Staff profile salary card: monthly salary, last payment (date/amount), outstanding salary, **Record salary payment** (supports partial amount), **Set salary**.
- Payroll page: runs remain for bulk monthly processing, but add a **run detail** (staff, earned, deductions, net, paid) and **partial payment** per item. Deductions stay visible but zero by default with "No deduction policy configured."
- If the business prefers the manual card workflow, runs can be hidden without deleting the tables (historical items remain readable).

### D7. Attendance
Keep as is. Add: staff monthly summary (already computed server-side), status colour, and "clear day". No deductions.

### D8. Settings and access
- Rename **Employees & Access** to **Login Accounts & Access** and describe it as "people who can sign in".
- It keeps: create account, role, status, password, capabilities, discount limit.
- Staff owns workforce information. Cross-link both ways (staff profile ↔ login account).
- Hide the `employee` role from the contact form (unused).

### D9. Capabilities page
Add `staff`, `audit`, `warehouse`, `stitching` groups and labels; otherwise raw keys appear under "Other". Add presets (Cashier, Accountant, Manager) later, not now.

---

## E. Proposed Navigation

```
Main
  Sales        (POS, Sales list, Returns)
  Inventory    (Products, Stock movements, Valuation, Transfers, Adjustments)
  Purchases
  Contacts     (Customers, Suppliers, All contacts)
  Staff        (All staff, Attendance, Payroll)
  Stitching    (Customer orders, Production & cost, Reports)
  Expenses
  Reports
  Settings     (General, Sales & POS, Purchases, Inventory, Printing,
                Login accounts & access, Commissions, Audit history)
  Utilities    (Platform tools only when authorized)
```

Staff replaces the idea of a second employee directory. Settings keeps only *access* administration. The two screens link to each other instead of duplicating.

---

## F. Business Rules Preserved by the Proposal

| Rule | How it is preserved |
|---|---|
| One human identity | `staff_profiles` remains the workforce identity; unique `(company_id, user_id)` and `(company_id, contact_id)` stay. The simplified form never creates a second profile; it links or creates a single one. |
| Login identity | Login stays a `users` row + `company_user` membership. The checkbox only sets `staff_profiles.user_id`; permissions remain on `company_user.permission_overrides`. |
| No shared login | The unique key prevents one user from being linked to two staff profiles in the same company. Multi-company membership remains one user, many memberships. |
| Company membership | Unchanged; staff creation with a new account reuses `UserProvisioningService` (organization + company pivots). |
| Staff financial history | The staff subledger and its cash links are unchanged. The action-based form maps to the same stored `entry_type`/`kind` values. |
| Contact/commercial relationship | Contacts stay commercial. `contact_id` remains an optional backend link; no auto-created contacts; no duplicate ledgers. |
| Salary earned vs paid | Earned = obligation (credit), paid = settlement (debit); payroll approval/payment keeps the same split. |
| Advances and settlements | Advance = debit, returned = credit, approved work = credit; the example 10,000 − 8,000 − 2,000 = 0 remains. |
| Labour/job work payments | Stored under `production` with a clearer label ("Labour / Job Work"); no stored value changes. |
| Commission | Sales commission stays in the Commission module; assignee/work commission stays in the staff ledger. Labels are disambiguated ("Sales commission" vs "Work commission"). |
| Owner withdrawals | Not staff; remain separate (no owner ledger yet). |
| Company isolation | Every query keeps the company scope; forms resolve staff/contacts under the active company. |

---

## G. Migration and Backward Compatibility

| Proposed change | Existing DB | Dependencies | Migration requirement | Risk |
|---|---|---|---|---|
| Hide `relationship` from form; derive "Has login" | `staff_profiles.relationship` | None found in app/report/permission code | None (display-only); keep the column | Low |
| Hide `contact_id` from form; auto-link when unambiguous | `staff_profiles.contact_id`, unique key | Staff ledger does not use it; Contacts unaffected | None; optional read-only "Linked contact" in details | Low–Medium (auto-link must not guess) |
| De-emphasize `category` | `staff_profiles.category` | Only list filter/display | None; keep filter until the business decides | Low |
| `staff_code` | `staff_profiles.staff_code`, unique per company | Search/display only | None | Low |
| `cnic`, `left_on` | columns exist | None | None | Low |
| Action-first ledger form | `staff_ledger_entries.entry_type/kind` | Expense recognition reads `kind=earned` + credit | None (same stored values); labels only | Low |
| Rename "Production" label | stored `production` | `expenseBetween` does not match values by name (it sums earned credits) | None for display; a stored-value rename would need a data migration and is **not recommended** | Low if display-only |
| Payroll per-person card + partial payments | `payroll_runs`, `payroll_items`, `staff_ledger_entries` | Salary history, P&L staff expense | New UI/controller; partial payment needs a new paid-amount flow on items | Medium |
| Run detail screen | existing tables | none | None (read-only view) | Low |
| Rename Settings → Login Accounts | none | Navigation labels | None | Low |
| Hide contact `employee` role | `contacts.roles` JSON | None | None (existing rows keep the value) | Low |
| Capabilities labels/groups | `company_user.permission_overrides` | None | None | Low |

**Historical data:** nothing is deleted. Removed fields remain in the database and in existing records, so historical staff and payroll data stay readable. The only irreversible action would be dropping columns, which is explicitly **not** proposed.

---

## H. Prioritized Implementation Plan

### 1. Essential simplifications (do first)
| Change | Affected modules | Risk |
|---|---|---|
| Action-first ledger entry form mapping to the existing type/kind pairs | `Staff/Show`, `StaffController`, `StaffLedgerService` validation | Medium (must keep stored values and tests) |
| Required name (reject an empty display name) | `StaffService`, `StaffProfileRequest` | Low |
| Hide `relationship`, `contact_id`, `staff_code`, `cnic`, `left_on` from the primary form; show derived "Has login" | `Staff/Index`, `StaffService` | Low |
| Net-balance explanation and collapse of the six type cards | `Staff/Show` | Low |
| Capabilities groups/labels for `staff.*`/`audit.*` | `Company/EmployeeCapabilities` | Low |
| Rename Settings → "Login Accounts & Access" and cross-link with Staff | navigation, `Company/Employees` | Low |

### 2. Important UX improvements
| Change | Affected modules | Risk |
|---|---|---|
| Staff profile page with Summary/Ledger/Attendance/Access sections | new `Staff/Show` structure, `StaffController` | Medium |
| Salary card on the staff profile + partial salary payment | `StaffController`, `PayrollService`, `Staff/Show` | Medium–High (financial) |
| Payroll run detail + partial item payment | `PayrollService`, `Staff/Payroll` | Medium–High |
| Attendance monthly summary on the profile | `AttendanceService`, `Staff/Show` | Low |
| Login-account checkbox (link or create) with permission presets | `Staff/Index`, `UserProvisioningService` | High (identity/security) |
| Terminology pass: Labour / Job Work instead of Production in staff contexts; "Sales commission" vs "Work commission" | display strings across Staff, Stitching, Commission, reports | Low (display-only) |

### 3. Optional future enhancements
- Staff code / biometric id, CNIC and exit date in a "Details" tab.
- Attendance leave reasons and shift definitions (needs business rules).
- Payroll deductions/overtime (needs business rules).
- Contact auto-link by normalized phone with a review prompt.
- Capability presets (Cashier, Accountant, Manager).
- Staff report (payroll cost by month, advances outstanding).

---

## Appendix — Screens Inspected and Evidence

| Screen | Evidence level | Where |
|---|---|---|
| Staff list + add/edit dialog | `[S]` source | `resources/js/Pages/Staff/Index.tsx`, `StaffController`, `StaffService`, `StaffProfileRequest` |
| Staff ledger + entry form | `[S]` source | `resources/js/Pages/Staff/Show.tsx`, `StaffLedgerService` |
| Attendance | `[S]` source | `resources/js/Pages/Staff/Attendance.tsx`, `AttendanceService`, `StaffAttendance` |
| Payroll + salary config | `[S]` source | `resources/js/Pages/Staff/Payroll.tsx`, `PayrollService`, `PayrollRun`, `PayrollItem`, `StaffSalaryStructure` |
| Settings → Employees | `[S]` source | `resources/js/Pages/Company/Employees.tsx`, `CompanyEmployeeController`, `UserProvisioningService` |
| Capabilities | `[S]` source | `resources/js/Pages/Company/EmployeeCapabilities.tsx`, `EmployeeCapabilityController` |
| Contacts | `[S]` source | `contacts/*`, `ContactController`, `ContactService`, `CreateContactRequest` |
| Sales commission | `[S]` source | `Company/Commissions/*`, `CommissionController`, `CommissionService` |
| Navigation | `[S]` source | `resources/js/features/navigation/registry.ts` |
| Settings hub | `[S]` source | `Company/Settings.tsx`, `Company/Settings/categories.tsx` |

**Not provided:** screenshots and browser interaction evidence (no browser session available). If required, run the app in an isolated environment and capture the eleven listed screens; the recommendations above do not depend on visual styling, only on fields, actions and terminology confirmed in source.
