# Invenos UI Navigation Implementation

**Status:** Implemented  
**Scope:** Workspace, Company ERP, Platform Console, login/context redirects, permission-aware navigation, mobile navigation, cleanup.  
**Companion audit:** `docs/architecture/ui-navigation-audit.md`  
**Companion proposal:** `docs/architecture/ui-navigation-proposal.md`

---

## 1. Three Application Experiences

```text
LOGIN
  │
  ├── WORKSPACE              /workspace
  │   ├── Company launcher
  │   └── Business administration
  │
  ├── COMPANY ERP            /
  │   └── Operational modules only
  │
  └── PLATFORM CONSOLE       /platform/organizations
      ├── Platform administration
      ├── Platform settings
      └── Platform utilities
```

No separate deployment or application boundary was introduced. All three experiences reuse Laravel, Inertia, React, TypeScript, existing routes, and M1–M4 context/authorization.

### One business workspace (2026-11-17)

The Workspace is presented as a **single business** containing multiple companies. The organization the workspace is backed by is no longer surfaced as a switchable concept:

- The header shows the business name and the label "Business"; there is no organization switcher.
- `Workspace/Index` lists the user's companies plus "Create company"; there is no "choose a business group" branch.
- Tabs are **Companies**, **Team**, **Activity**, with a **Shared Product Catalog** entry for catalog managers.
- `/organization/select` and `/organization/switch` remain routed for the backend contract and existing tests, but no UI links to them.
- Copy across Workspace and Organization pages uses "business", not "organization" or "business group".

Registration remains invitation-only; no auto-provisioned workspace on signup. The tenant boundary is still `organizations`, and nothing about isolation changed.

### Workspace scope integrity (2026-11-19)

Every workspace entry now matches the data it actually reads. Surfaces that turned out to be installation-wide or company-scoped were removed or moved.

| Entry | Data it reads | Scope | Status |
| --- | --- | --- | --- |
| Companies (cards, create, edit, access) | `organization->companies()` | Business | kept |
| Team | `organization_user` for the active organization | Business | kept |
| Business details | that one `organizations` row | Business | kept |
| Activity | `audit_logs` where `organization_id` = active | Business | kept |
| Products | `products` where `organization_id` = active | Business | kept |
| Businesses (provision) | all `organizations` rows | Installation | kept, admin only |
| System health | DB / storage / queue facts | Installation | kept, admin only |
| Settings (`/settings`) | one global `settings` row | Installation | About System only |
| Business / Receipt settings | same global row | Installation | unlinked |
| Backup & Restore | whole-database dump, no company column | Installation | removed from UI |
| Audit log (`/utilities/audit-log`) | same `audit_logs` rows as Activity | Business (duplicate) | unlinked |
| Recycle bin | `Sale`/`PurchaseBill`/`Product` trashed rows | **Company** | moved to the company ERP sidebar |

Consequences:

- The workspace never presents company data as if it were business data.
- Company-operational settings (receipt, POS, inventory, sales, purchases, invoice prefix) live only under `/company/settings`. The installation `settings` row is a fallback default source, documented in `settings-architecture-audit.md`.
- Backup keeps working for support and the scheduler but is no longer a UI destination, because it cannot be company-scoped.

---

## 2. Workspace

### 2.1 Route and shell

- `GET /workspace` — `workspace.index`, authenticated, no company context required.
- The route renders `Workspace/Index`.
- Organization pages (`/organization/*`) use the same `WorkspaceLayout`.

### 2.2 Workspace layout

`resources/js/layouts/WorkspaceLayout.tsx` provides:

- Invenos branding.
- Current business group name.
- Business group switcher for multi-group admins.
- A link back to the active business when one exists.
- Shared user menu.
- Permanent Workspace navigation:
  - Home
  - Shared Product Catalog (organization catalog managers only)
  - Manage Business Group (authorized current-group admins only)
- Contextual Business Group tabs on `/organization/*`:
  - Businesses
  - People
  - Activity History
  - Group settings (the existing overview/profile page)
- The Shared Product Catalog is an organization-scoped Workspace surface at `/workspace/catalog/products`. It does not require an active company and does not expose company inventory, stock movements, purchase costs, or Adjust Stock.
- The Invitations page is reached contextually from People, not from the permanent navigation.
- All admin navigation is shown only when the current organization role grants the required permission. `organizationAdmin` remains a compatibility fallback when the permission list is empty.
- Horizontal, scrollable navigation on mobile.

### 2.3 Business launcher

`resources/js/Pages/Workspace/Index.tsx` is a welcoming business launcher:

- Heading: **Welcome to Invenos**.
- Description: **Choose a business to get started.**
- Shows accessible businesses as simple cards with initials, name, and **Open business**.
- Business group names appear only when more than one group is visible.
- No organization codes, status/count badges, membership roles, technical context, financial metrics, charts, or analytics.
- Empty states offer only an authorized action:
  - Current group admin: **Create business**.
  - Admin with no active group: **Choose business group**.
  - Employee/member: ask a business administrator for access.
- No permanent Create company button competes with the business launcher.

Company entry uses the existing `POST /company/switch` route.

### 2.4 Business group switching

- Business group switcher lives in the Home header.
- It is shown when the user administers multiple groups, or when the current group is not administered but an administered group exists.
- Switching uses the existing `POST /organization/switch` route.
- Server redirects to `/workspace` after switching.
- Switching clears business-scoped client state.
- If the active business belongs to a different group, the server removes `active_company_id` so business and group context cannot become incompatible.
- Company resolution filters accessible companies to the active organization. If no organization is selected and multiple companies are accessible, no company is selected; the user remains in Home.

### 2.5 Business Group administration

The Business Group area uses existing routes only:

```text
Businesses        /organization/companies
People            /organization/members
Activity History  /organization/audit
Group settings    /organization
Invite People     /organization/invitations   (linked from People)
```

Visible terminology:

| Current UI | Simplified UI |
| --- | --- |
| Workspace | Home |
| Organization | Business group |
| Company / Companies | Business / Businesses |
| Organization members | People |
| Organization invitations | Invite people |
| Organization audit | Activity History |
| Organization overview | Business Group / Group settings |
| Company access | Business access |
| Company role | Business role |

No route, permission key, model, table, or API name was renamed.

---

## 3. Company ERP

### 3.1 Operational sidebar

`resources/js/layouts/Sidebar.tsx` now contains only:

```text
Home
Inventory
Sales
Purchases
Payments
Expenses
Contacts
Reports
Modules > Clinic (permission-filtered)
Settings (company-scoped placeholder)
```

Removed from the company sidebar:

- Organization Overview.
- Organization Members.
- Invitations.
- Companies.
- Organization Audit Log.
- Platform Organizations.
- Platform/global Utilities.
- Platform/global Settings.

### 3.2 Header and company switching

- Company switcher remains in the header.
- Single-company users see a static company chip.
- Multi-company users see a grouped company dropdown.
- Company management is no longer inside the company switcher.
- User menu provides Home, Platform Console (platform admin), and Sign out.
- Organization administration is not available from the company sidebar.

### 3.3 Mobile Company ERP

Bottom navigation remains:

```text
Home · Inventory · POS · Sales · More
```

More contains operational destinations plus the company-scoped Settings placeholder:

```text
Payments · Expenses · Contacts · Reports · Clinic · Settings
```

Organization administration, platform administration, and platform settings are intentionally not in the operational More grid.

### 3.4 Clinic permission

The Clinic module entry is now gated by `canModule('clinic')`. Users without clinic access no longer see a link that would return 403.

### 3.5 Company Settings

- Company ERP retains a **Settings** entry in the desktop sidebar and mobile More grid.
- It links to `/company/settings` and is visible only to company admins.
- The page uses plain labels:
  - Business details
  - Money and dates
  - Receipts
- Company settings are stored per company in `company_settings`; Company A cannot change Company B settings.
- Company settings are authorized by `settings.view` and `settings.manage`. Manager and Cashier do not receive either permission in this increment.
- Invoice, purchase, payment, stock-report, and report PDF printing use the active company settings.
- Platform/global settings remain under `/settings/*` with `auth + can:settings.access` and are not linked from Company ERP.
- Company users cannot access platform settings.
- POS, Inventory, Sales, Purchase, and Account settings remain future increments.

---

## 4. Platform Console

### 4.1 Routes

`Platform/*`, `settings/*`, and `utilities/*` use `PlatformLayout`.

`settings` and `utilities` route groups were moved outside `company.required` because they are platform/global administration:

```text
auth + can:settings.access   → /settings/*
auth + can:utilities.access  → /utilities/*
```

This lets a platform administrator access platform settings/utilities without an active company, while authorization remains unchanged.

### 4.2 Platform layout

`resources/js/layouts/PlatformLayout.tsx` provides:

- Invenos Platform identity.
- Console badge.
- Home link when the user also has organization admin access.
- Shared user menu.
- Navigation:
  - Business groups
  - Settings
  - Backup
  - Recycle bin
  - System audit
  - System health
- Responsive horizontal navigation.

### 4.3 Platform audit

`AuditLogController` remains organization-scoped for organization admins. A platform administrator without an active organization can open the platform system audit and see the platform-wide audit list. Organization admins cannot use the platform utility route.

---

## 5. Login and Redirects

`AuthenticatedSessionController` preserves `redirect()->intended(...)` and chooses a default destination:

| Persona/situation | Default destination |
| --- | --- |
| Platform administrator | Platform Console (`/platform/organizations`) |
| User with one accessible company | Company ERP (`/`) |
| User with multiple accessible companies | Workspace (`/workspace`) |
| Organization admin with no company | Workspace (`/workspace`) |
| User with no company and no organization admin access | Dashboard (which follows existing no-company behavior) |
| Deep link / intended URL | Intended URL first |

Invitations, password reset, session restoration, company switching, and existing deep links continue to use their existing routes and middleware.

---

## 6. Context Consistency

### Company switch

`CompanySwitchController` now sets:

- `active_company_id`
- `active_organization_id = company.organization_id`

This prevents the header from showing a company from another organization while organization navigation still points at the old organization.

### Organization switch

`OrganizationSwitchController` now:

- Sets `active_organization_id`.
- Clears `active_company_id` when the active company belongs to another organization.
- Redirects to Workspace.

Authorization behavior is unchanged. Both switches still validate membership; frontend visibility is not the security boundary.

---

## 7. Permission Visibility

- Company modules remain permission-filtered through the existing company role map.
- Business Group contextual tabs require the current organization admin role.
- Organization member-only users do not see administration tabs or Manage Business Group.
- Platform Console pages require platform administrator permissions.
- Platform settings/utilities are not exposed to company admins or organization admins.
- Single-company users do not see a company dropdown.
- Users with multiple companies retain the header switcher.
- Organization admin visibility no longer uses “any accessible organization is administered.”

---

## 8. Route Changes and Reuse

### New route

```text
GET /workspace          workspace.index
GET /company/settings   company.settings   (company-scoped placeholder)
```

### Changed behavior

```text
POST /organization/switch  → redirects to Workspace
POST /company/switch       → sets active organization too
```

### Moved middleware scope

```text
/settings/*    auth + settings.access
/utilities/*   auth + utilities.access
```

They no longer require a company context.

### Reused routes

All existing organization, company, platform, and settings routes were reused. No organization management functionality was rebuilt. The only added company route is the `/company/settings` placeholder; existing platform `/settings/*` routes and their authorization are unchanged.

---

## 9. Navigation Removed or Consolidated

- Organization group removed from the company operational sidebar.
- Platform group removed from the company operational sidebar.
- Utilities group removed from the company operational sidebar.
- Platform/global Settings group removed from the company operational sidebar.
- Company-scoped Settings placeholder added to the company sidebar.
- Companies removed from the operational mobile More sheet.
- Platform Settings not added to the operational mobile More sheet; company-scoped Settings added there.
- “Manage companies” removed from the company switcher; it is available through Workspace.
- Duplicate Settings components consolidated into `resources/js/Pages/components/SettingsComponents.tsx`.
- Stale “Business records remain shared until M3” copy replaced.
- Organization switching removed from the Companies page; it now lives in the Workspace header.
- Route highlighting now uses exact matching for index entries and segment-aware matching for child routes.
- Organization admin visibility uses the current organization only.
- Clinic module visibility uses the clinic permission.

Workspace UX simplification v2:

- Permanent Workspace tabs consolidated to **Home** and **Manage Business Group**.
- Overview, People, Invitations, Businesses, and Activity History removed from the permanent tab bar.
- Business Group tabs are contextual and appear only on `/organization/*`.
- People replaces “Organization members.”
- Invite People replaces “Organization invitations” and is linked from People.
- Activity History replaces “Organization audit,” hides raw event keys, entity IDs, and IP addresses, and adds Previous/Next paging using the existing paginator.
- Businesses replaces “Companies” and the create/edit form is collapsed behind **Add business**.
- Business group settings remain reachable through **Group settings**, not a permanent overview tab.
- Wide People, Invitation, and Activity tables were replaced with responsive cards/lists.
- Visible terminology uses business group/business/people language; database, model, route, permission, and API names are unchanged.

---

## 10. Files Created / Modified

### Created

- `resources/js/layouts/WorkspaceLayout.tsx`
- `resources/js/layouts/PlatformLayout.tsx`
- `resources/js/features/navigation/UserMenu.tsx`
- `resources/js/Pages/Workspace/Index.tsx`
- `tests/Feature/Workspace/WorkspaceNavigationTest.php`
- `docs/architecture/ui-navigation-implementation.md`

### Modified

- `resources/js/app.tsx` — Workspace/Platform layout selection.
- `resources/js/layouts/Sidebar.tsx` — operational-only sidebar.
- `resources/js/layouts/Header.tsx` — user menu and company switcher.
- `resources/js/layouts/BottomNav.tsx` — operational-only mobile More.
- `resources/js/components/CompanySwitcher.tsx` — static single-company state; no management link.
- `resources/js/Pages/Organization/Companies.tsx` — removed duplicate organization switching; updated copy.
- `resources/js/Pages/settings/UsersUnavailable.tsx` — Settings component import.
- `routes/web.php` — Workspace route; settings/utilities platform scope.
- `app/Http/Controllers/Auth/AuthenticatedSessionController.php` — permission-aware default destination.
- `app/Http/Controllers/CompanySwitchController.php` — organization alignment.
- `app/Http/Controllers/OrganizationSwitchController.php` — clear incompatible company; Workspace redirects.
- `app/Http/Controllers/AuditLogController.php` — platform-audit fallback.
- `app/Http/Controllers/CompanyManagementController.php` — removed obsolete admin organization prop.
- `tests/Feature/Organization/OrganizationContextTest.php` — Workspace redirect expectation.
- `tests/Feature/Foundation/FoundationCompatibilityTest.php` — platform-admin login expectation.
- `resources/js/Pages/components/SettingsComponents.tsx` — consolidated responsive settings layout.

### Removed

- `resources/js/Pages/settings/components/SettingsComponents.tsx` (duplicate implementation).

### Workspace UX Simplification v2

Modified:

- `resources/js/layouts/WorkspaceLayout.tsx` — two-item Workspace nav; contextual Business Group tabs.
- `resources/js/Pages/Workspace/Index.tsx` — Welcome/business launcher and authorized empty states.
- `resources/js/Pages/Organization/Companies.tsx` — Businesses, collapsible create/edit, responsive access management.
- `resources/js/Pages/Organization/Members.tsx` — People cards and contextual Invite person link.
- `resources/js/Pages/Organization/Invitations.tsx` — Invite People form and invitation cards.
- `resources/js/Pages/Organization/AuditLog.tsx` — Activity History list without raw event/entity/IP details.
- `resources/js/Pages/Organization/Overview.tsx` — Business Group/Group settings terminology.
- `resources/js/Pages/Organization/SelectOrganization.tsx` — Choose a business group.
- `resources/js/Pages/Company/NoCompany.tsx` — friendly no-business-access state.
- `resources/js/Pages/Company/Settings.tsx` — company-scoped settings placeholder.
- `resources/js/Pages/Platform/Organizations.tsx` — business group terminology.
- `resources/js/features/navigation/UserMenu.tsx` — Home label.
- `resources/js/layouts/PlatformLayout.tsx` — Home label and Business groups navigation.
- `resources/js/layouts/Sidebar.tsx` — company Settings entry.
- `resources/js/layouts/BottomNav.tsx` — company Settings entry in mobile More.
- `resources/js/components/CompanySwitcher.tsx` — business terminology.
- `routes/web.php` — company-scoped `/company/settings` placeholder route.
- `tests/Feature/Company/CompanySettingsTest.php` — company/platform settings boundary coverage.

No company settings functionality, schema, or permissions were added.

---

## 11. Verification

### Frontend

```text
npm run build
```

Result: **passes** (`tsc` + Vite production build).

### Tests

```text
358 passed / 13 failed
```

The focused settings/authorization run passed **39 tests (158 assertions)**, and the final company-settings/print/backup run passed **15 tests (59 assertions)**. The full suite retains the same 13 pre-existing failures tracked through M4 and unrelated to this settings work:

- Architecture directory test.
- Branding x2.
- Dashboard report shape.
- Database sale cascade.
- Example route.
- Profile x5.
- Reports inventory shape.
- Sales insufficient-stock expectation.

New Workspace navigation tests: **8 passed**. Company Settings tests cover admin access, denial for Manager/Cashier, company isolation, print usage, and backup persistence.

Frontend build after Workspace UX v2 and the Company Settings implementation: **passes**. Company settings are company-scoped and admin-only; platform settings, membership, and M1–M4 behavior are unchanged.

---

## 12. Known Limitations

1. **Platform settings remain global.** The UI now places them in Platform Console, but it does not invent company or personal settings because their backend storage and authorization do not exist.
2. **Company settings are placeholder-only.** Company ERP has a scoped Settings destination at `/company/settings`, but no company settings storage, permissions, or forms exist yet.
3. **Personal settings/profile do not exist yet.** `/profile` is a pre-existing 404; no placeholder navigation was added.
4. **Home is not a full analytics dashboard.** It intentionally remains a business launcher plus Business Group administration.
5. **Business group selection remains a fallback.** Multi-group admins normally switch from the Home header; `/organization/select` still exists for redirect/recovery cases.
6. **Platform Console Settings uses the existing SettingsLayout.** Platform settings and organization administration have separate navigation, but the settings sublayout remains a shared existing component.
7. **Platform admin login always goes to Platform Console.** This is intentional and differs from the prior dashboard default; intended deep links still take precedence.
8. **Legacy placeholder routes remain.** `/settings/users` and `/settings/permissions` remain as compatibility placeholders for their existing tests; they are not linked from navigation.

---

## 13. Remaining Recommendations

- Add a real Personal Settings area when profile routes exist.
- Add company-scoped settings storage and authorization before exposing Company Settings.
- Consider a durable `/administration` route if the Workspace admin hub grows beyond the current tab set.
- Replace the compatibility placeholders with redirects to Organization → Members/Invitations once the placeholder contract is no longer needed.
- Add end-to-end browser coverage for Workspace company selection, organization switching, and mobile admin tabs.
