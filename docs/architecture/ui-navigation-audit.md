# Invenos Frontend Navigation Audit

**Status:** Original read-only audit — implementation now delivered in `docs/architecture/ui-navigation-implementation.md`  
**Scope:** Frontend navigation, organization/company administration discoverability, settings architecture, permission visibility, and mobile navigation  
**Evidence:** Current working tree, `git show 7ad87e9:resources/js/layouts/Sidebar.tsx`, current route definitions, M1–M4 architecture docs  
**Implementation:** Workspace, operational-only Company ERP, and separate Platform Console are implemented; this document remains the baseline that drove that work.

---

## 1. Executive Summary

The original Invenos sidebar was a compact operational shell. The current sidebar preserves the operational modules but adds an always-visible **Organization** section and platform controls into the same primary navigation.

The most significant current problems are:

1. Organization administration (five links) sits in the primary company sidebar.
2. Organization links are shown when **any** accessible organization is administered, even if the current organization is not — producing 403s.
3. Mobile navigation exposes only **Companies** from organization administration, so Overview, Members, Invitations, and Audit are effectively unreachable on mobile except by URL.
4. Current Settings is a platform-only area; company admins and organization admins have no settings entry, and the settings pages are global rather than clearly scoped.
5. Organization switching is buried inside the Companies page; there is no persistent organization control.
6. Active-route highlighting is incorrect for Settings and several nested sections.

The recommended direction is a minimal operational sidebar with a single low-priority **Administration** entry and a scoped settings/administration hub. The detailed proposal is in `docs/architecture/ui-navigation-proposal.md`.

---

## 2. Original Navigation

Recovered from `git show 7ad87e9:resources/js/layouts/Sidebar.tsx` (the state before the M1–M4 organization/company work).

### 2.1 Original desktop sidebar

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
├── Utilities
│   ├── Recycle Bin
│   ├── Audit Log
│   └── System Health
├── Settings
│   ├── General
│   ├── Business
│   ├── POS
│   ├── Inventory
│   ├── Sales
│   ├── Purchases
│   ├── Receipt
│   ├── Users & Permissions
│   ├── Backup
│   └── About
└── Modules
    └── Clinic Module
```

The original sidebar had:

- No organization administration.
- No platform organization administration.
- No company switcher.
- No permission-based module hiding.
- Settings and Utilities visible to every authenticated user.

### 2.2 Original mobile navigation

```text
Bottom navigation
├── Home
├── Inventory
├── POS (prominent)
├── Sales
└── More
    ├── Payments
    ├── Expenses
    ├── Contacts
    ├── Reports
    ├── Settings
    └── Clinic
```

### 2.3 Original header

The original header had search, notification/theme controls, quick actions, and a static avatar. It had no company or organization control.

---

## 3. Current Navigation

### 3.1 Current desktop company sidebar

From `resources/js/layouts/Sidebar.tsx` in the working tree.

Legend:

- `[company]` requires an active company.
- `[module]` requires the corresponding company permission module.
- `[org-admin]` is intended to require current-organization administration.
- `[platform]` requires the platform administrator flag.
- `[action]` requires the specific company permission action.

```text
Invenos sidebar
├── Brand block: Invenos + active company name (or organization name / “No company”)
├── Home                         [company]
├── ORGANIZATION                 [org-admin; currently any administered org]
│   ├── Overview
│   ├── Members
│   ├── Invitations
│   ├── Companies
│   └── Audit Log
├── Inventory                    [module: inventory]
├── Sales                        [module: sales]
│   ├── Sales List
│   ├── Create Sale              [action: sales.create]
│   └── Sale Returns             [action: returns.manage]
├── Purchases                    [module: purchases]
│   ├── Purchase List
│   ├── Create Purchase          [action: purchases.create]
│   └── Purchase Returns         [action: returns.manage]
├── Payments                     [module: payments]
├── Expenses                     [module: expenses]
│   ├── Expense List
│   ├── Add Expense              [action: expenses.create]
│   └── Expense Categories
├── Contacts                     [module: contacts]
├── Reports                      [module: reports]
│   ├── Day Book
│   ├── Sales Report
│   ├── Purchase Report
│   ├── Stock Report
│   ├── Financial Overview
│   ├── Profit & Loss
│   └── Product Ledger
├── PLATFORM                     [platform]
│   └── Organizations
├── Utilities                    [platform]
│   ├── Recycle Bin
│   ├── Audit Log
│   └── System Health
├── Settings                     [platform]
│   ├── General
│   ├── Business
│   ├── POS
│   ├── Inventory
│   ├── Sales
│   ├── Purchases
│   ├── Receipt
│   ├── Backup
│   └── About
├── Modules                      [company]
│   └── Clinic Module
└── Footer user block + logout
```

Evidence:

- Organization section: `Sidebar.tsx:127-168`.
- Platform section: `Sidebar.tsx:297-311`.
- Utilities: `Sidebar.tsx:313-340`.
- Settings: `Sidebar.tsx:342-369`.
- Modules: `Sidebar.tsx:371-418`.
- Module gating: `Sidebar.tsx:170-295`.
- Company name/subtitle: `Sidebar.tsx:107-117`.

### 3.2 Current desktop states

#### Company user

Home, operational modules, Modules/Clinic, and no organization/platform/settings controls.

#### Organization admin with active company

Operational sidebar plus the Organization section; no Settings, Utilities, or Platform.

#### Organization admin with no active company

Organization section remains, Home is hidden, and the brand subtitle falls back to the organization name. Company switcher is hidden because there is no active company.

#### Platform admin

Platform Organization section plus Utilities and Settings. If the platform admin is also a company member, the full operational sidebar is also present. This produces the longest sidebar state.

### 3.3 Current mobile bottom navigation

From `resources/js/layouts/BottomNav.tsx`.

```text
Bottom navigation
├── Home                 [company]
├── Inventory            [module: inventory]
├── POS                  [action: sales.create, prominent]
├── Sales                [module: sales]
└── More
    ├── Companies         [any org admin, current org not checked]
    ├── Payments          [module: payments]
    ├── Expenses          [module: expenses]
    ├── Contacts          [module: contacts]
    ├── Reports           [module: reports]
    ├── Settings          [platform only]
    └── Clinic            [module: clinic]
```

The More sheet has no Organization Overview, Members, Invitations, or Audit links. Organization admin access on mobile is therefore limited to Companies.

### 3.4 Header, switchers, and profile

- Desktop company switcher sits in the header: `Header.tsx:61-66`.
- Compact mobile company switcher sits beside the mobile brand: `Header.tsx:41-47`.
- The switcher groups companies by organization and supports search: `CompanySwitcher.tsx:47-66`.
- The switcher offers “Manage companies” to organization admins: `CompanySwitcher.tsx:184-198`.
- No organization switcher exists in the header.
- Organization switching exists in the Companies page when the user administers more than one organization: `Organization/Companies.tsx:196-209`.
- `/organization/select` exists but is primarily a redirect target when no organization context is available.
- The header avatar is not a menu: `Header.tsx:127-129`.
- Logout is in the sidebar footer: `Sidebar.tsx:421-440`.

### 3.5 Current settings navigation

`resources/js/Pages/settings/components/SettingsComponents.tsx:4-14` defines:

```text
Settings
├── General
├── Business
├── POS
├── Inventory
├── Sales
├── Purchases
├── Receipt
├── Backup & Restore
└── About System
```

The `/settings` dashboard repeats the same sections as cards: `resources/js/Pages/settings/Index.tsx:6-15`.

The Settings sidebar is visible only when `user.is_platform_admin` is true: `Sidebar.tsx:343-369`.

The route group is under `company.required` and `can:settings.access`: `routes/web.php:251-274`. The gate is platform-only: `AppServiceProvider.php:50`.

Additional settings facts:

- `/settings/users` exists but renders the “User administration has moved” placeholder.
- `/settings/permissions` exists but is not linked from navigation.
- The organization profile/preferences screen is separate at `/organization`, not under Settings.
- There is no company settings area in the UI.
- There is no personal/profile settings screen; the existing `/profile` routes are absent and produce the pre-existing 404 test failures.
- Two `SettingsComponents.tsx` files exist:
  - `resources/js/Pages/settings/components/SettingsComponents.tsx` (used by settings pages).
  - `resources/js/Pages/components/SettingsComponents.tsx` (duplicate/unused by current settings pages).

### 3.6 Route context

From `routes/web.php`:

- Organization administration: `/organization/*`, middleware `auth`, `organization.required`, `organization.admin` (`:56-72`).
- Platform organization provisioning: `/platform/*`, middleware `auth`, `can:platform.organizations.provision` (`:74-79`).
- Settings: `/settings/*`, inside `auth` + `company.required`, with `can:settings.access` (`:251-274`).
- Company switch: `POST /company/switch` under `auth` (`:43-54`).
- Organization switch/select: under `auth`, outside `company.required` (`:48-50`).

---

## 4. Recent Changes

The changes since `7ad87e9` are visible in `git diff --stat 7ad87e9 -- resources/js`:

- `Sidebar.tsx`: 238 changed lines.
- `BottomNav.tsx`: 37 changed lines.
- `Header.tsx`: 24 changed lines.
- New `CompanySwitcher.tsx`.
- New `Organization` screens.
- New `Platform/Organizations` screen.
- Old `settings/UsersList`, `UserForm`, `Permissions`, and mock `data/users.ts` removed.
- `SettingsComponents` duplicated.
- M4 added company-context and client-state reset helpers without adding new navigation items.

### Change map

| Period | Evidence | Navigation/UI effect |
| --- | --- | --- |
| M1 | `m1-organization-company-foundation.md` | Organization/company data model and context foundation; no intended primary-nav growth |
| M2 | `m2-company-context-security-audit.md`, `CompanySwitcher.tsx` | Company switcher added to header; company context surfaced in brand |
| M3-A | `m3-a-organization-administration.md` | Organization sidebar section (Overview, Companies, Audit) and Platform Organizations added |
| M3-B | `m3-b-organization-membership.md` | Members and ownership management added to Organization nav |
| M3-C | `m3-c-invitations.md` | Invitations added to Organization nav |
| M3-E/F | `m3-e-f-company-access-administration.md` | Companies management expanded; company member controls added |
| M3-0 | `m3-authorization-foundation.md` | Permission-based module visibility; Settings/Utilities become platform-only |
| M4-F | `m4-f-frontend-company-context.md` | Company context hook and client-state reset; no new nav items |

---

## 5. Current UI Complexity Findings

### F1 — Organization administration is in the primary operational sidebar

**Severity: High**

Five organization administration links are rendered above Inventory/Sales/Purchases. This makes organization administration look like a daily operational module and pushes business modules down.

Evidence: `Sidebar.tsx:127-168`.

### F2 — Organization links can be shown when the current organization is not administered

**Severity: High**

The sidebar uses:

```ts
organizationAdmin ||
organizations.some(candidate => candidate.is_admin === true)
```

`organizationAdmin` is the current-organization flag, but the fallback checks any accessible organization. If the user administers Organization A while the active organization is Organization B, the Organization section is visible, but `/organization/*` routes require current-organization admin and return 403.

Evidence: `Sidebar.tsx:50-54`; `EnsureOrganizationAdmin.php:15-19`; `routes/web.php:56-57`.

The same mistake exists in BottomNav: `BottomNav.tsx:55-58` and `:78`.

### F3 — Mobile organization administration is incomplete

**Severity: High**

Desktop exposes Overview, Members, Invitations, Companies, and Audit. Mobile More exposes only Companies. An organization admin cannot reach Members, Invitations, or Audit on mobile without typing a URL.

Evidence: `BottomNav.tsx:38-46`, `:77-86`.

### F4 — Settings is platform-only, not a settings hub

**Severity: High**

Settings is hidden for company admins, managers, cashiers, and organization admins. The route gate is platform-only. The pages themselves are global installation settings, not scoped company/organization settings.

Evidence: `Sidebar.tsx:343-369`; `routes/web.php:251`; `AppServiceProvider.php:50`; `SettingsController.php:18-34`.

This creates three discoverability gaps:

- Company admins have no settings entry.
- Organization admins manage organization preferences only through `/organization`.
- Ordinary users have no personal settings entry.

### F5 — Organization switching is buried

**Severity: Medium-High**

The only persistent organization selector is inside the Companies page and only appears when `adminOrganizations.length > 1`. There is no organization switcher in the header or administration shell. `/organization/select` is effectively a recovery/selection route, not a normal navigation control.

Evidence: `Organization/Companies.tsx:196-209`; `OrganizationSwitchController.php:16-37`.

### F6 — Company and organization contexts can appear inconsistent

**Severity: Medium-High**

The header stores active company and active organization independently. Company switching writes only `active_company_id`; organization switching writes only `active_organization_id`. In a multi-organization account, the UI can show a company from one organization while organization navigation reflects another.

Evidence: `CompanySwitchController.php:27-30`; `OrganizationSwitchController.php:55-59`; `HandleInertiaRequests.php:58-63`.

This is primarily a context/UX risk to address when navigation is refactored. Frontend visibility must not be treated as authorization.

### F7 — Active navigation state is wrong for Settings and several nested groups

**Severity: Medium**

`isActive()` uses `url.startsWith(href)` for every non-root link. Consequences:

- On `/settings/business`, `General` is active because `/settings` is a prefix.
- On `/sales/returns`, `Sales List` and `Sale Returns` can both appear active.
- On `/expenses/categories`, `Expense List` and `Expense Categories` can both appear active.

Evidence: `Sidebar.tsx:63-67`, `:79-85`, `:357-365`.

### F8 — Clinic module is visible without clinic permission

**Severity: Medium**

The Modules group is shown whenever a company exists, and the Clinic entry is not filtered by `canModule('clinic')`. A user without clinic access sees an entry that leads to a 403.

Evidence: `Sidebar.tsx:371-418`; mobile correctly filters Clinic in `BottomNav.tsx:77-86`.

### F9 — Organization administration has no local sub-navigation

**Severity: Medium**

Overview, Members, Invitations, Companies, and Audit are separate pages with no shared tab bar or breadcrumb. Desktop relies entirely on the sidebar section; mobile has no route to most of them. The pages themselves do not provide a common “Organization” shell.

### F10 — Company creation and management are mixed into one long page

**Severity: Medium**

`Organization/Companies` contains organization selector, company create/edit form, company list, member counts, member management drawer, and company switching. Company switching is an operational context action; company creation/member management is administration. The page conflates them.

Evidence: `Organization/Companies.tsx:213-291` (create/edit), `:293-360` (list), `:125-160` (member management).

### F11 — Company switcher is noisy for single-company users

**Severity: Low-Medium**

`CompanySwitcher` renders whenever a company exists and `companies.length > 0`, even when there is exactly one company. It becomes a dropdown with one option. A static company label would be clearer for single-company users.

Evidence: `CompanySwitcher.tsx:68-70`.

### F12 — Dead/duplicated navigation surfaces

**Severity: Low**

- Two Settings component implementations exist; one is unused.
- `/settings/users` and `/settings/permissions` remain as routes but are not in navigation.
- Old Users/Permissions screens were deleted.
- `UsersUnavailable` tells users to go to Organization, but the settings navigation does not link to it.

Evidence: `resources/js/Pages/settings/components/SettingsComponents.tsx`; `resources/js/Pages/components/SettingsComponents.tsx`; `routes/web.php:261-265`; `UsersUnavailable.tsx`.

### F13 — Stale copy and no context indicator

**Severity: Low-Medium**

The Companies page still says “Business records remain shared until M3,” which is outdated after M4. The header/sidebar shows the active company but not a persistent active-organization label when operating inside a company. There are no breadcrumbs on organization pages.

Evidence: `Organization/Companies.tsx:190-192`; `Header.tsx`; `Sidebar.tsx:107-117`.

---

## 6. Permission Visibility Analysis

| Audience | Current navigation visibility | Backend gate | Problem |
| --- | --- | --- | --- |
| Platform administrator | Operational modules if company member; Platform; Utilities; Settings | Platform flags/gates; company permissions for operational | Sidebar is very long; platform settings are global; Settings is unreachable without an active company because route group is under `company.required` |
| Organization owner | Organization section; operational if company member | `organization.admin`; company permissions | Organization in primary sidebar; no Settings; ownership transfer inside Members |
| Organization admin | Organization section; operational if company member | `organization.admin`; company permissions | Same; no Settings; no organization switcher in header |
| Organization member | No Organization section; operational if company member | Company permissions | Correctly excluded from organization administration |
| Company admin | All operational modules; no Settings/Utilities/Platform | Company role permissions | No settings entry despite being company admin; organization controls only if separately org admin |
| Company manager | Operational modules minus destructive actions; no Settings | Company role permissions | Correct operational gating; no settings |
| Cashier | Dashboard, Sales, Payments, Contacts, Inventory/Purchases/Expenses/Reports view; no Returns/Settings | Company role permissions | Clinic Modules entry is still visible without clinic permission |
| Organization admin with no company | Organization section; no Home; no company switcher | Organization admin | Can manage companies; operational nav absent; no explicit onboarding path |
| Multi-organization admin | Organization section; buried org switch in Companies | Current-org admin routes | Section can be visible for wrong organization; no persistent switcher |

Frontend visibility is not a security boundary. All organization routes still enforce `organization.required` + `organization.admin`; all company routes enforce `company.required` + company permissions. The navigation issues above are discoverability and context problems, not authorization bypasses.

---

## 7. Responsive/Mobile Audit

| Area | Current behavior | Issue |
| --- | --- | --- |
| Primary bottom nav | Home, Inventory, POS, Sales, More | Operational and simple; good |
| More sheet | Companies, Payments, Expenses, Contacts, Reports, Settings, Clinic | Organization administration reduced to Companies only; Settings only for platform |
| Organization pages | No mobile tabs/route from More except Companies | Members/Invitations/Audit unreachable through UI |
| Company switcher | Compact in mobile header | Good, but single-company users still get a dropdown |
| Organization switcher | Absent from mobile | Multi-org admins must use Companies desktop-like page |
| Settings | SettingsLayout provides horizontal scroll tabs | Only reachable by platform admins |
| Nested menus | More is a flat grid | Simpler than nested, but admin screens do not fit the flat grid model |
| Profile/logout | Sidebar footer; mobile sidebar drawer | No avatar menu; logout not directly in bottom nav |

The mobile shell can remain simple if administration is moved to a dedicated entry rather than added to the More grid.

---

## 8. Navigation Inventory

| Screen | Current location | User audience | Proposed location | Reason |
| --- | --- | --- | --- | --- |
| Company switcher | Header (desktop + compact mobile) | Any company member | Header — keep | Frequent context switch, not administration |
| Organization selector (multi-org) | Companies page only | Organization admin | Administration header | Current org switch should be available wherever administration is used |
| Select organization | `/organization/select` recovery page | Organization admin | Administration header / first-run state | Selection should be discoverable and contextual |
| No-company state | `/no-company` | User with no company | Standalone onboarding state | Explains blocked operational access |
| Organization overview/profile | Sidebar > Organization > Overview | Owner/admin | Administration > Organization > Overview | Organization admin, not daily operation |
| Organization members | Sidebar > Organization > Members | Owner/admin | Administration > Organization > Members | Occasional administration |
| Organization invitations | Sidebar > Organization > Invitations | Owner/admin | Administration > Organization > Invitations | Occasional administration |
| Organization companies | Sidebar > Organization > Companies | Owner/admin | Administration > Organization > Companies | Company creation/management, not switching |
| Organization audit | Sidebar > Organization > Audit Log | Owner/admin | Administration > Organization > Audit Log | Administrative audit |
| Company create/edit | Inline on Organization/Companies | Organization admin | Administration > Organization > Companies > Create/Edit | Should be a focused action, not inline with list |
| Company member management | Companies page drawer | Organization admin | Administration > Organization > Companies > Members | Administration inside company management |
| Platform organizations | Sidebar > Platform > Organizations | Platform admin | Administration > Platform > Organizations | Platform-only area |
| Settings dashboard | Sidebar > Settings > General | Platform admin | Administration > Platform > Settings; future scoped Settings | Current settings are global/platform |
| Business settings | Sidebar > Settings > Business | Platform admin currently | Settings > Company (future backend) / Platform settings now | Business data is company-level, but backend is currently global |
| POS settings | Sidebar > Settings > POS | Platform admin currently | Settings > Company (future) / Platform settings now | Same backend-scope limitation |
| Inventory settings | Sidebar > Settings > Inventory | Platform admin currently | Settings > Company (future) / Platform settings now | Same |
| Sales settings | Sidebar > Settings > Sales | Platform admin currently | Settings > Company (future) / Platform settings now | Same |
| Purchase settings | Sidebar > Settings > Purchases | Platform admin currently | Settings > Company (future) / Platform settings now | Same |
| Receipt settings | Sidebar > Settings > Receipt | Platform admin currently | Settings > Company (future) / Platform settings now | Same |
| Backup & Restore | Sidebar > Settings > Backup | Platform admin | Administration > Platform > Backup | Platform/global operation |
| About System | Sidebar > Settings > About | Platform admin | Administration > Platform > About | Platform information |
| Recycle Bin | Sidebar > Utilities | Platform admin | Administration > Platform > Utilities | Platform utility |
| System Audit Log | Sidebar > Utilities > Audit Log | Platform admin | Administration > Platform > Utilities > Audit | Platform audit, distinct from organization audit |
| System Health | Sidebar > Utilities > System Health | Platform admin | Administration > Platform > Utilities > System Health | Platform utility |
| User administration placeholder | `/settings/users` route | None | Remove from nav; redirect to Organization > Members | Superseded by organization administration |
| Permissions placeholder | `/settings/permissions` route | None | Remove/dead route cleanup | Superseded by organization/company roles |
| Invitation acceptance | Public `/invitations/{token}` | Invited user | Public standalone page | Token is the authorization boundary |
| Profile/user menu | Header avatar only | Any user | Header user menu | Personal settings and logout need a consistent home |
| Mobile More > Companies | Bottom nav More | Organization admin | Administration entry / full admin area | Mobile admin is not a flat operational grid |

---

## 9. UX Principles Assessment

| Principle | Current assessment |
| --- | --- |
| Navigation simplicity | Operational sidebar is still relatively simple, but organization section adds five primary links and platform admins get Platform + Utilities + Settings groups |
| Context clarity | Company is visible in header/sidebar; organization is not persistently visible; company/organization contexts can diverge |
| Discoverability | Company operations are easy; organization owners find admin because it is over-exposed; mobile admins cannot find most organization pages |
| Progressive disclosure | Weak: organization administration is always visible to admins, and platform tools are all expanded as groups |
| Consistency | Desktop and mobile differ for organization administration; Settings is platform-only while organization settings live elsewhere |
| Active state | Incorrect for Settings and prefix-matched nested items |
| Responsive simplicity | Bottom nav is simple; admin navigation is incomplete rather than complex |

---

## 10. Prioritized Problems

| Priority | Problem | Impact |
| --- | --- | --- |
| P0 | Organization admin visibility uses any-org fallback | 403s and misleading navigation |
| P0 | Organization section in primary sidebar | Clutters daily operations for owners/admins |
| P1 | Mobile organization pages inaccessible | Owners/admins cannot administer on mobile |
| P1 | Settings is platform-only and global | No clear company/organization/personal settings model |
| P1 | No persistent organization switcher | Multi-org admins must navigate through Companies |
| P2 | Company/organization context mismatch | Wrong context labels and admin links |
| P2 | Active route highlighting | Confusing navigation state |
| P2 | Clinic Modules permission mismatch | Visible link leads to 403 |
| P2 | No common organization sub-navigation | Desktop-only, fragmented admin |
| P3 | Single-company switcher noise | Unnecessary control |
| P3 | Duplicate/dead settings surfaces | Confusing maintenance and discoverability |
| P3 | Stale M3 copy and absent organization label | Outdated context messaging |

---

## 11. Handoff

The proposed navigation architecture, three options, settings hierarchy, company switching/management UX, and a navigation-only migration plan are in:

`docs/architecture/ui-navigation-proposal.md`

This document records the read-only audit baseline. The subsequent implementation is documented in `docs/architecture/ui-navigation-implementation.md`, including the Workspace shell, operational-only Company ERP sidebar, Platform Console, login redirects, context alignment, and mobile navigation.
