# Invenos Navigation Architecture Proposal

**Status:** Option C implemented — see `docs/architecture/ui-navigation-implementation.md`  
**Companion audit:** `docs/architecture/ui-navigation-audit.md`  
**Implementation record:** `docs/architecture/ui-navigation-implementation.md`

---

## 1. Design Goals

1. Restore the original Invenos operational focus.
2. Keep organization/company/platform administration discoverable but out of the daily workspace.
3. Separate **switching** from **managing**.
4. Respect existing backend authorization; do not imply functionality that does not exist.
5. Preserve company context clarity at all times.
6. Keep mobile simple and complete for both operations and administration.

**Hard constraint:** This proposal is navigation-only. It does not move backend ownership, permissions, routes, or context logic. Where a proposed tab has no backend yet (company settings, personal settings), it is explicitly marked future.

---

## 2. Option A — Minimal Operational Sidebar

Everything administrative lives inside Settings. No separate administration entry.

### 2.1 Sidebar

```text
Company sidebar
├── Home
├── Inventory
├── Sales
│   ├── Sales List
│   ├── Create Sale
│   └── Sale Returns
├── Purchases
│   ├── Purchase List
│   ├── Create Purchase
│   └── Purchase Returns
├── Payments
├── Expenses
│   ├── Expense List
│   ├── Add Expense
│   └── Expense Categories
├── Contacts
├── Reports
│   ├── Day Book
│   ├── Sales Report
│   ├── Purchase Report
│   ├── Stock Report
│   ├── Financial Overview
│   ├── Profit & Loss
│   └── Product Ledger
├── Modules
│   └── Clinic
└── Settings        [only if the user has any settings scope]
    ├── Personal    [future]
    ├── Company     [future backend]
    ├── Organization
    └── Platform
```

### 2.2 Settings hierarchy

```text
Settings
├── Personal (future)
│   ├── Profile
│   └── Preferences
├── Company (future backend)
│   ├── Business
│   ├── POS
│   ├── Inventory
│   ├── Sales
│   ├── Purchases
│   └── Receipt
├── Organization (current org admin)
│   ├── Overview
│   ├── Members
│   ├── Invitations
│   ├── Companies
│   ├── Audit Log
│   └── Preferences
└── Platform (platform admin)
    ├── Organizations
    ├── Backup & Restore
    ├── Utilities
    └── About
```

### 2.3 Company switcher

Header, unchanged. Single-company users see a static company chip; multi-company users see a grouped dropdown.

### 2.4 Organization access

- Organization admin opens Settings → Organization.
- Company creation/member management lives under Settings → Organization → Companies.
- Organization switching appears inside the Organization settings header when more than one organization is administered.

### 2.5 Evaluation

| Dimension | Assessment |
| --- | --- |
| Operational simplicity | Excellent — no administration in the primary sidebar |
| Admin discoverability | Weak — organization owners must know to open Settings |
| Company switching | Clear in header |
| Company creation/manage | Discoverable only through Settings |
| User complexity | Low for ordinary users; high for admins |
| Best use case | Businesses that rarely change organization/company structure |

**Disadvantage:** Organization owners may not find administration, and organization switching becomes hidden inside a settings area.

---

## 3. Option B — Operational Sidebar + Dedicated Administration

Operational sidebar remains untouched. A separate administration mode owns organization, company, platform, and settings navigation.

### 3.1 Company sidebar

```text
Company sidebar
├── Home
├── Inventory
├── Sales
├── Purchases
├── Payments
├── Expenses
├── Contacts
├── Reports
└── Modules
    └── Clinic
```

No administration entries in the primary sidebar. A single lightweight entry point lives in the header/user menu:

```text
Header
├── Company switcher
├── Quick actions
└── User menu
    ├── Administration   [org admin / platform admin]
    ├── Settings         [platform admin now; scoped settings later]
    └── Sign out
```

### 3.2 Dedicated administration shell

```text
Administration
├── Organization
│   ├── Overview
│   ├── Members
│   ├── Invitations
│   ├── Companies
│   └── Audit Log
├── Platform          [platform admin only]
│   ├── Organizations
│   ├── Utilities
│   └── Backup & Restore
└── Settings
    ├── Organization preferences
    └── Platform settings
```

### 3.3 Company switcher

Header. Switching remains a header action. Organization management is never mixed into the switcher.

### 3.4 Organization access

- Administration entry is visible to current-organization admins and platform admins.
- Administration shell has its own sub-navigation, so organization pages do not depend on the operational sidebar.
- Organization switching is a control inside the administration header.

### 3.5 Evaluation

| Dimension | Assessment |
| --- | --- |
| Operational simplicity | Excellent |
| Admin discoverability | Good — explicit Administration entry |
| Context clarity | Good — clear mode switch between operations and administration |
| Company switching | Clear in header |
| Company creation/manage | Clear under Administration → Organization → Companies |
| User complexity | Medium for admins; low for everyone else |
| Best use case | Growing organizations with multiple companies and frequent administration |

**Disadvantage:** Adds a second navigation mode. If implemented as a fully separate shell, it can feel heavy for an occasional settings change.

---

## 4. Option C — Recommended Hybrid

The operational sidebar stays minimal. Administration is a single low-priority entry that opens a compact administration hub. Settings are scoped inside the hub, not mixed into daily navigation.

### 4.1 Primary company sidebar

```text
Company sidebar
├── Home
├── Inventory
├── Sales
│   ├── Sales List
│   ├── Create Sale
│   └── Sale Returns
├── Purchases
│   ├── Purchase List
│   ├── Create Purchase
│   └── Purchase Returns
├── Payments
├── Expenses
│   ├── Expense List
│   ├── Add Expense
│   └── Expense Categories
├── Contacts
├── Reports
│   ├── Day Book
│   ├── Sales Report
│   ├── Purchase Report
│   ├── Stock Report
│   ├── Financial Overview
│   ├── Profit & Loss
│   └── Product Ledger
├── Modules
│   └── Clinic
└── Administration        [secondary footer entry; org admin or platform admin only]
```

Rules:

- No Organization section in the primary sidebar.
- No Platform section in the primary sidebar.
- No Utilities or Settings group in the primary sidebar.
- Company users without administration scope see exactly the operational sidebar.
- `Modules > Clinic` is permission-filtered.

### 4.2 Header

```text
Header
├── Company switcher (or static company chip for one company)
├── Operational quick actions
├── Search / notifications / theme
└── User menu
    ├── Administration       [if authorized]
    ├── Settings             [if authorized]
    └── Sign out
```

The user menu is the recommended home for account-level actions. The current avatar is non-interactive.

### 4.3 Administration hub

```text
Administration
├── Organization
│   ├── Overview
│   ├── Members
│   ├── Invitations
│   ├── Companies
│   └── Audit Log
├── Settings
│   ├── Organization preferences
│   └── Platform settings        [platform admin only]
└── Platform                     [platform admin only]
    ├── Organizations
    ├── Utilities
    └── Backup & Restore
```

The hub uses tabs or a compact secondary rail. It does not add a second permanent sidebar to the operational shell.

- Organization tabs are visible only for the **current** organization admin/owner.
- Platform tabs are visible only for platform administrators.
- Organization switching appears in the hub header when more than one organization is administered.
- Current organization name is always visible in the hub.

### 4.4 Settings hierarchy

```text
Settings
├── Personal (future)
│   ├── Profile
│   └── Preferences
├── Company (future backend)
│   ├── Business
│   ├── POS
│   ├── Inventory
│   ├── Sales
│   ├── Purchases
│   └── Receipt
├── Organization (current org admin)
│   ├── Overview
│   ├── Members
│   ├── Invitations
│   ├── Companies
│   ├── Audit Log
│   └── Preferences
└── Platform (platform admin)
    ├── Organizations
    ├── Utilities
    ├── Backup & Restore
    └── About
```

**Current-backend feasibility:**

| Scope | Current status | Navigation rule now |
| --- | --- | --- |
| Personal | Not implemented (`/profile` absent) | Do not expose until routes/pages exist |
| Company | Not implemented; current `/settings/*` are global | Do not label current settings as company settings |
| Organization | Implemented at `/organization/*` | Move entry into Administration → Organization |
| Platform | Implemented; platform-only `/settings/*` | Keep under Administration → Platform |

This distinction is important: the proposal does not move backend settings ownership. It only gives existing scopes a clearer home.

### 4.5 Company switching

- Keep company switching in the header at all times when a company is active.
- Multi-company: grouped dropdown by organization, showing company code and organization.
- Single-company: static company chip (no dropdown).
- No company: no switcher; the no-company screen explains that an organization admin must provide company access.
- Switching is not company management. It never opens creation/edit forms.
- On switch, clear company-scoped client state (already implemented in M4-F).

### 4.6 Organization switching

- Separate from company switching.
- Appears in the Administration hub header when the user administers more than one organization.
- Shows the current organization even when there is only one.
- Does not appear in the operational header for ordinary company users.
- Organization administration links always target the current organization; never show links based on “any accessible organization.”

### 4.7 Company creation and management

- Company creation lives in Administration → Organization → Companies.
- The Companies page should separate:
  - Company list/status.
  - Create/edit company.
  - Member/role management.
  - Company switching (link back to the header control, not an inline management action).
- For an organization with no companies, the page shows an onboarding empty state with “Create the first company.”
- Creating a company should feel like an administrative setup action, not a switch action.
- Creating a company may open a focused form/drawer fed by the existing `POST /organization/companies` endpoint; no backend change is required.
- A future dedicated company setup screen is reasonable if onboarding grows, but is not required for the navigation fix.

### 4.8 Evaluation

| Dimension | Assessment |
| --- | --- |
| Operational simplicity | Excellent — primary sidebar is operational only |
| Admin discoverability | Good — one Administration entry in a predictable place |
| Context clarity | Good — company in header, organization in admin hub |
| Company switching | Clear and separate from management |
| Settings scoping | Good — only existing backend scopes are exposed |
| User complexity | Low for ordinary users; medium for admins |
| Mobile | Strong — admin is not forced into the More grid |
| Best use case | Recommended default for Invenos |

---

## 5. Structure Comparison

| Criterion | Option A: Settings-only | Option B: Dedicated Administration | Option C: Hybrid |
| --- | --- | --- | --- |
| Primary sidebar minimal | Yes | Yes | Yes |
| Organization discoverability | Low | High | Medium-High |
| Extra navigation mode | No | Yes | Lightweight hub |
| Company switch visibility | Header | Header | Header |
| Company creation | Buried in Settings | Clear in admin | Clear in admin |
| Mobile admin completeness | Weak | Good | Good |
| Backend-change risk | Low | Medium | Low-Medium |
| Recommended | No | Valid alternative | **Yes** |

---

## 6. Recommended Architecture: Option C

### Why Option C

1. **Protects the original philosophy.** Daily users see only operational modules.
2. **Keeps administration discoverable.** Owners/admins have one predictable Administration entry.
3. **Separates switch from manage.** The header switches companies; Administration manages companies.
4. **Fits current backend boundaries.** Organization pages already exist; platform settings already exist; no fake company/personal settings are exposed.
5. **Works on mobile.** Administration can be a full-screen hub with tabs; it does not have to fit into the operational More grid.
6. **Supports progressive disclosure.** Organization controls appear only for current-org admins; platform controls only for platform admins.

### Current access points during migration

Until a dedicated administration route exists, the existing pages can be used without backend changes:

```text
Administration entry (org admin)  → /organization
Administration entry (platform)   → /platform/organizations
Settings entry (platform)         → /settings
```

If a user is both a current-org admin and platform admin, the Administration hub exposes both Organization and Platform tabs. The hub can be a frontend layout over the existing routes; no controller or route changes are required for the first migration step.

---

## 7. Permission Visibility for the Proposal

| Entry/Control | Visible to | Hidden from | Backend source of truth |
| --- | --- | --- | --- |
| Operational modules | Company members with module permissions | Users without company/module permission | Company role permission map |
| Create Sale / Create Purchase | Roles with create action | Cashier where not granted | Company permissions |
| Administration | Current organization owner/admin, platform admin | Organization members, company-only users | `organization.admin`, platform flag |
| Organization tabs | Current organization owner/admin | Non-admin org members | `organization.required` + `organization.admin` |
| Organization switch | Users administering >1 organization | Single-org admins can see static org label | `OrganizationResolver::adminOrganizations` |
| Companies / Create Company | Current org owner/admin | Company-only users | `organization.admin` |
| Platform tabs | Platform admin | Everyone else | `can:platform.*` |
| Platform settings | Platform admin | Company/org admins | `settings.access` |
| Company switch | Members of >1 company | Single-company users see static label | `CompanyResolver::accessibleCompanies` |
| Company management | Current org admin | Company-only users | `organization.admin` |
| Personal settings | Future authenticated users | — | Future profile routes |

**Important:** Navigation visibility must use the **current** organization admin flag, not “any accessible organization is administered.” If there is no active organization but the user has admin access to another organization, route them through Administration → organization selection rather than showing dead links.

---

## 8. Navigation-Only Migration Plan

This plan changes frontend composition only. It does not modify authorization, routes, controllers, context resolution, or database.

### Step 1 — Correct visibility guard

- Replace the any-org fallback with current-organization admin visibility.
- Keep a separate no-org state that directs administrators to organization selection.
- Apply the same rule to desktop and mobile.

### Step 2 — Remove administration from the primary sidebar

- Remove the Organization section.
- Remove Platform, Utilities, and Settings groups from the primary sidebar.
- Keep the operational modules and permission filtering.
- Fix the Clinic module’s `canModule('clinic')` gate.

### Step 3 — Add the Administration entry

- Add one secondary Administration entry in the sidebar footer or user menu.
- Visible only to current-org admins and platform admins.
- Point to existing `/organization` and/or `/platform/organizations` until an admin hub layout exists.
- Do not add organization controls to the operational header for ordinary users.

### Step 4 — Add a compact administration layout

- Wrap existing organization pages with a shared admin tab bar: Overview, Members, Invitations, Companies, Audit.
- Show current organization name and, for multi-org admins, an organization selector.
- Reuse the existing Companies page selector logic; no new backend contract required for the first iteration.
- Platform pages get a separate Platform tab/section.

### Step 5 — Move settings entry points

- Keep platform settings accessible to platform admins.
- Do not add Company or Personal settings links until the backend exists.
- If settings are shown inside Administration, label them “Platform settings” to avoid implying company ownership.
- Remove `/settings/users` and `/settings/permissions` from navigation; redirect or retire placeholders later.

### Step 6 — Company switching and management

- Keep company switching in the header.
- Render a static company chip for single-company users.
- Remove Companies from the mobile More grid.
- Move company creation/edit/member management to Administration → Organization → Companies.
- Ensure creating a company does not silently switch context.

### Step 7 — Mobile administration

- Keep operational bottom nav unchanged.
- Put Administration and Settings in the user menu.
- Use a full-screen admin hub with tabs for organization pages.
- Do not add nested organization menus to the More grid.

### Step 8 — Active states and cleanup

- Fix Settings active state by using exact path matching for index pages and suffix-aware matching for submenus.
- Fix Sales/Purchases/Expenses prefix highlighting.
- Remove the duplicate unused `Pages/components/SettingsComponents.tsx` after confirming no imports.
- Remove stale “until M3” copy from the Companies page.
- Add an organization/company context label in admin headers.

### Step 9 — QA

Test at minimum:

- Company admin.
- Company manager.
- Cashier.
- Organization member.
- Organization admin with one organization.
- Organization admin with multiple organizations.
- Organization admin with no active company.
- Platform admin with company access.
- Platform admin without company.
- Mobile for each of the above.

Navigation visibility is not authorization; every existing backend middleware remains in force.

---

## 9. Future (Not Part of Navigation-Only Migration)

These require backend work and must not be faked in the navigation:

- Personal profile/settings routes and pages.
- Company-scoped settings storage and authorization.
- Durable organization switching preference.
- Shared server prop for organization admin list outside Companies.
- A dedicated `/administration` route if the hub needs its own URL.
- Company onboarding/setup workflow beyond the existing create endpoint.

---

## 10. Recommendation Summary

Adopt **Option C — Hybrid**:

```text
Minimal operational sidebar
+ header company switcher
+ one low-priority Administration entry
+ compact administration hub
+ scoped settings/support links only where backend exists
```

This restores the original Invenos operational simplicity without burying organization owners. It also keeps company switching, company creation, organization administration, and platform settings conceptually separate.

### Implementation outcome

The implemented version uses:

- `/workspace` as the organization Workspace and company launcher.
- `WorkspaceLayout` for Workspace and existing `/organization/*` pages.
- Operational-only `Sidebar` for Company ERP.
- `PlatformLayout` for `/platform/*`, `/settings/*`, and `/utilities/*`.
- Permission-aware login redirects and context-aligned company/organization switching.

See `docs/architecture/ui-navigation-implementation.md` for the actual routes, layouts, tests, and limitations.
