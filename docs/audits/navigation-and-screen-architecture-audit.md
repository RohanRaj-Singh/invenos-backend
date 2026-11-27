# Invenos — Sidebar, Navigation & Screen Architecture Audit

**Status:** Audit only. No React, CSS, route, permission, database or financial code was changed.
**Branch / HEAD:** `variation/clothing-erp` / `bf53af1`
**Working tree:** already contained substantial uncommitted work; it was preserved untouched.
**Scope:** company ERP shell, workspace shell, platform screens, settings, utilities, employee and commission screens, desktop and mobile navigation.

---

## 1. Executive summary

The navigation is not broken, but it has grown by accretion rather than by user workflow.

- The company sidebar now renders **16–17 rows plus two group headings** for an administrator (before expanding Sales/Purchases/Expenses/Reports).
- **Commission alone owns 5 sidebar destinations** (My Commission, Calculator, History, Rules, Settings) split across two unrelated groups, so a supporting utility looks like a major module.
- **Settings is not a destination.** It is a label inside the operational sidebar containing four unrelated links. The real installation settings area (`/settings`, backup, audit log) has **no navigation entry at all**.
- **Platform administration has no persistent navigation.** `/platform/*`, `/settings/*` and `/utilities/*` all render inside `WorkspaceLayout`, whose only links are Home/Team/Activity/Business/Products; a platform page shows none of those as active and offers no path to sibling platform pages.
- **The mobile shell has two independent navigations** (bottom bar + slide-out sidebar) that expose different subsets of the same destinations.
- Labels are inconsistent: Organization ↔ Business ↔ Company, Team ↔ People ↔ Members ↔ Users & Employees.
- Reports are duplicated differently in the sidebar and on the Reports landing page: each exposes items the other does not.

The recommendation is **Option A — operational sidebar + two hubs (Settings, Utilities), with commission operations consolidated into one Commissions workspace and commission configuration kept under Settings**. It removes 9 of the current 17 rows without changing a single route, permission, or financial workflow.

---

## 2. Current navigation hierarchy

### 2.1 Company ERP (desktop)

Source: `resources/js/layouts/Sidebar.tsx` (hard-coded JSX, not a config file) and `resources/js/layouts/AppLayout.tsx`.

```text
Company sidebar (admin profile, clinic enabled)
├── Home                                  /
├── Inventory                             /inventory
├── Sales                                 (collapsible)
│   ├── Sales List                        /sales
│   ├── Create Sale                       /sales/pos
│   └── Sale Returns                      /sales/returns
├── Purchases                             (collapsible)
│   ├── Purchase List                     /purchases
│   ├── Create Purchase                   /purchases/new
│   └── Purchase Returns                  /purchases/returns
├── Payments                              /payments
├── Expenses                              (collapsible)
│   ├── Expense List                      /expenses
│   ├── Add Expense                       /expenses/new
│   └── Expense Categories                /expenses/categories
├── Contacts                              /contacts
├── Reports                               (collapsible)
│   ├── Day Book                          /reports/day-book
│   ├── Sales Report                      /reports/sales
│   ├── Purchase Report                   /reports/purchases
│   ├── Stock Report                      /reports/stock
│   ├── Financial Overview                /reports/financial-overview
│   ├── Profit & Loss                     /reports/pnl
│   └── Product Ledger                    /reports/product-ledger
├── Modules                               (collapsible, only when clinic.view)
│   └── Clinic Module                     /clinic
├── SETTINGS  (text heading, not a link)
│   ├── Company Profile                   /company/settings
│   ├── Users & Employees                 /company/employees
│   ├── Sales Commission Rules            /company/commission-rules
│   └── Commission Settings               /company/commission-settings
├── UTILITIES (text heading, not a link)
│   ├── My Commission                     /company/commissions/mine
│   ├── Commission Calculator             /company/commissions/calculator
│   └── Commission History                /company/commissions
└── Recycle Bin                           /utilities/recycle-bin   (platform admins only)
Footer: avatar + user name + platform role
```

Counts (verified from the JSX conditions):

| User | Visible top-level rows | Headings | Notes |
| --- | --- | --- | --- |
| Company admin | 16 | 2 (Settings, Utilities) | + 3 submenu rows if all sections expanded (Sales/Purchases/Expenses/Reports total 16 children) |
| Company admin + platform admin | 17 | 2 | adds Recycle Bin |
| Salesman | 5 | 1 (Utilities) | Home, Inventory, Sales, Contacts, My Commission |
| User with only `commissions.manage` | 4 operational + 2 | 2 | Settings heading contains only commission config links |

`Sales`, `Purchases`, `Expenses`, `Reports` open automatically when the URL starts with that prefix; otherwise they start closed. There is no persisted open/closed state.

### 2.2 Workspace and organization shell

Source: `resources/js/layouts/WorkspaceLayout.tsx`; every page under `Workspace/`, `Organization/`, `Platform/`, `settings/`, `utilities/` uses it (`resources/js/app.tsx` lines 40–48).

```text
Header: Invenos | Organization name | [Open company] | UserMenu
Nav row: Home (/workspace, exact)
         Team (/organization/members)          if organizationAdmin
         Activity (/organization/audit)        if organizationAdmin
         Business (/organization, exact)       if organizationAdmin
         Products (/workspace/catalog/products) if catalogManage
Body: the page
```

Not present in this nav: Organization Invitations, Organization Companies, any platform page, any settings page, any utility page. Those are reachable only through cards/buttons inside a page or by URL.

### 2.3 Platform screens

Routes exist for `platform/organizations`, `platform/companies`, `platform/users`, `platform/admins` (`routes/web.php` lines 128–143, 401–408). They render in `WorkspaceLayout` (`app.tsx` lines 40–48). Their **only** entry point is the “System” card grid on the workspace hub (`resources/js/Pages/Workspace/Index.tsx` lines 386–390):

```text
Workspace → System cards
├── Businesses        /platform/organizations   (requires platform.organizations.provision)
├── Companies         /platform/companies       (requires platform.admin)
├── Users             /platform/users
├── Super admins      /platform/admins
└── System health     /utilities/system-health  (requires utilities.access)
```

There is no System link in the persistent nav, no active state on platform pages, and no sibling navigation once there.

### 2.4 Mobile

- `AppLayout` renders the same `Sidebar` in a slide-out drawer (`AppLayout.tsx` lines 40–60), plus `BottomNav`.
- `BottomNav` (`resources/js/layouts/BottomNav.tsx` lines 38–45, 61–77):
  - bottom bar: Home, Inventory, POS, Sales, More;
  - More sheet: Payments, Expenses, Contacts, Reports, Clinic, **Settings → `/company/settings`**;
  - it is hidden on `/sales/pos` (POS has its own bar).
- The drawer exposes the full desktop sidebar, including Settings/Utilities. So employees, commission screens, workspace and profile are reachable only via the hamburger drawer — not via the bottom bar.
- Workspace pages have no bottom navigation; the workspace nav row scrolls horizontally.
- “Open company” in the workspace header is `hidden ... sm:inline-flex` (`WorkspaceLayout.tsx` line 55–62), so small screens rely on the company cards.

---

## 3. Complete screen inventory

Permissions are the route middleware, not a UI guess. “Own reason to exist?” is the audit judgement; “Could fold?” is about UI consolidation only, not deleting functionality.

### 3.1 Operational company screens

| Screen | Route | Parent nav | Purpose / main actions | Permission | Own reason? | Could fold? |
| --- | --- | --- | --- | --- | --- | --- |
| Dashboard | `/` | Home | KPIs, quick actions, activity | `dashboard.view` | Yes | No |
| Inventory | `/inventory` | Inventory | Stock list, adjustments, movements, valuation, low stock, import/export | `inventory.view` (+ action perms) | Yes | No |
| Product detail/edit | `/inventory/product/{id}` | Inventory | Product record and stock history | `products.view/edit` | Yes | Detail of Inventory |
| Product import wizard | `/inventory/import/*` | Inventory | Spreadsheet onboarding | `catalog.manage` | Yes | Keep as wizard |
| Sales list | `/sales` | Sales | Sales register, filters, drill-down | `sales.view` | Yes | No |
| POS | `/sales/pos` | Sales | Create a sale | `sales.create` | Yes | No |
| Sale returns | `/sales/returns`, `/sales/returns/{id}` | Sales | List and process returns | `returns.view/manage` | Yes | No |
| Sale detail/print | `/sales/{id}` | Sales list | Record, receipt, print/PDF | `sales.view`, `sales.printInvoice` | Yes | Detail |
| Purchases | `/purchases`, `/purchases/new`, `/purchases/{id}` | Purchases | Purchase register, entry, detail | `purchases.view/create/print` | Yes | No |
| Purchase returns | `/purchases/returns` | Purchases | Return list/detail | `returns.view` | Yes | No |
| Payments | `/payments` | Payments | Customer/supplier payments, print | `payments.view/create/delete` | Yes | No |
| Expenses | `/expenses`, `/expenses/new`, `/expenses/{id}`, `/expenses/categories` | Expenses | Expense register, entry, categories | `expenses.view/create` | Yes | No |
| Contacts | `/contacts`, `/contacts/create`, `/contacts/{id}` | Contacts | Customers/suppliers ledger | `contacts.view/create/edit/delete` | Yes | No |
| Reports landing | `/reports` | Reports | Report gallery (8 cards) | `reports.view` | Yes | Keep; reconcile with sidebar |
| Individual reports | `/reports/*` | Reports landing / sidebar | Day book, sales, purchases, stock, P&L, cash flow, balance sheet, party, ledgers, low stock | `reports.view` (+ export/print) | Yes | One landing + detail pages |
| Clinic | `/clinic`, patient/visit pages | Modules → Clinic Module | Patients, visits, prescriptions | `clinic.view/manage` | Yes | No |

### 3.2 Company administration screens

| Screen | Route | Parent nav | Purpose / main actions | Permission | Own reason? | Could fold? |
| --- | --- | --- | --- | --- | --- | --- |
| Company Settings | `/company/settings` | SETTINGS → Company Profile | Business details, money/dates, receipts, POS defaults, stock, sale/purchase numbering; also a 4-card mini-hub | `settings.view` (save `settings.manage`) | Yes | Keep as the Settings hub |
| Employees | `/company/employees` | SETTINGS → Users & Employees | Invite, role, suspend/activate, remove, reset password, pending invitations resend/revoke | `employees.manage` | Yes | Keep; link from Settings hub |
| Employee capabilities | `/company/employees/{user}/capabilities` | Employee row (not nav) | Per-employee permission overrides | `employees.manage` | Yes | Detail of Employees |
| Commission rules | `/company/commission-rules` | SETTINGS → Sales Commission Rules | Create date-effective percentage/fixed rules, end rule | `commissions.manage` | Yes | Keep under Settings |
| Commission settings | `/company/commission-settings` | SETTINGS → Commission Settings | Toggle enabled / approval required (two values) | `commissions.manage` | Weak | Merge into Commission rules |
| Commission history | `/company/commissions` | UTILITIES → Commission History | List/filter calculations, open detail, CTA to calculator | `commissions.manage` | Yes | Becomes Commissions workspace (History tab) |
| Commission calculator | `/company/commissions/calculator` | UTILITIES → Commission Calculator | Preview eligible sales, save calculation | `commissions.manage` | Yes as a workflow | Becomes a tab of Commissions |
| Commission detail | `/company/commissions/{id}` | History row | Entries, adjustments, approve, void, pay | `commissions.manage`; pay also `commissions.payout` | Yes — action/permission boundary | No |
| My commission | `/company/commissions/mine` | UTILITIES → My Commission | Personal calculations and paid totals | `commissions.view` | Yes for salesmen | Hide for managers (History covers it) |
| Recycle bin | `/utilities/recycle-bin` | Company sidebar (platform admin) | Restore/permanently delete soft-deleted records | `utilities.access` (platform) | Yes | Move to platform Utilities/System hub |
| Audit log (platform) | `/utilities/audit-log` | **None** | Installation audit records | `utilities.access` | Yes | System hub |
| System health | `/utilities/system-health` | UserMenu + workspace card | Runtime status | `utilities.access` | Yes | System hub |
| Profile | `/profile` | UserMenu | Name/email, password, delete account | `auth` | Yes | No |

### 3.3 Workspace / organization screens

| Screen | Route | Parent nav | Purpose / main actions | Permission | Own reason? | Could fold? |
| --- | --- | --- | --- | --- | --- | --- |
| Workspace hub | `/workspace` | Workspace Home | Company launcher, create/edit company, edit company access, admin cards | `auth` (+ org permissions for actions) | Yes | Keep |
| Organization companies alias | `/organization/companies` | **None** | Renders the same Workspace hub (`CompanyManagementController@index` delegates) | organization admin + companies.view | No separate screen | Remove/redirect alias |
| Business details | `/organization` | Business | Organization name/contact/defaults/status | organization admin | Yes | Keep |
| People / team | `/organization/members` | Team | Roles, suspend/revoke, ownership transfer, link to invitations | organization admin | Yes | Keep |
| Invitations | `/organization/invitations` | **None** (button from People) | Invite people, revoke | organization admin | Yes | Keep; add nav/active state |
| Activity history | `/organization/audit` | Activity | Organization audit trail | organization admin | Yes | Keep |
| Choose organization | `/organization/select` | none (context switch) | Pick active organization | `auth` | Yes | Keep |
| Shared catalog | `/workspace/catalog/products*` | Products | Organization product templates; list re-exports the inventory ProductList UI | `organization.catalog.manage` | Yes | Keep (label distinct from company inventory) |

### 3.4 Platform screens

| Screen | Route | Parent nav | Purpose / actions | Permission | Own reason? | Could fold? |
| --- | --- | --- | --- | --- | --- | --- |
| Businesses (organizations) | `/platform/organizations` | Workspace System card | List/create organizations | `platform.organizations.provision` | Yes | System hub |
| Companies | `/platform/companies` | Workspace System card | Global company list/search/pagination | `platform.admin` | Yes | System hub |
| Users | `/platform/users` | Workspace System card | Global user directory | `platform.admin` | Yes | System hub |
| Super admins | `/platform/admins` | Workspace System card | List/add/remove platform admins | `platform.admin` | Yes | System hub |

### 3.5 Installation settings (platform only)

| Screen | Route | Parent nav | Purpose | Permission | Status |
| --- | --- | --- | --- | --- | --- |
| Settings dashboard | `/settings` | **None** | Links “Overview” + About only | `settings.access` | Orphaned |
| About system | `/settings/about` | Settings dashboard / SettingsLayout | Version/stack info | `settings.access` | Reachable only after `/settings` |
| Business settings (legacy) | `/settings/business` | **None** | Global business defaults | `settings.access` | Orphaned; overlaps organization/company forms |
| Receipt settings (legacy) | `/settings/receipt` | **None** | Global receipt defaults | `settings.access` | Orphaned; overlaps Company Settings → Receipts |
| Users | `/settings/users` | **None** | Stub: “User administration has moved” | `settings.access` | Stub + orphaned |
| Permissions | `/settings/permissions` | **None** | Renders the same stub | `settings.access` | Stub + orphaned |
| Backup & restore | `/settings/backup` | **None** | Installation backup/restore | `settings.access` | Fully implemented, intentionally unadvertised (code comment) |

### 3.6 Non-shell screens (kept outside navigation)

Login, forgot/reset/confirm password, invitation acceptance, no-company fallback, and print pages (`sales/SalePrint`, `PurchasePrint`, `PaymentPrint`, etc.). Print pages intentionally bypass the shell.

---

## 4. Route-to-screen mapping (navigation items)

| Sidebar / nav label | Group | Route name | URI | Controller | React page |
| --- | --- | --- | --- | --- | --- |
| Home | operational | `dashboard` | `/` | `DashboardController@index` | `dashboard/Dashboard` |
| Inventory | operational | `inventory.index` | `/inventory` | `InventoryController@index` | `inventory/Inventory` |
| Sales List | Sales | `sales.index` | `/sales` | `SaleController@index` | `sales/SalesList` (or equivalent) |
| Create Sale | Sales | `sales.pos` | `/sales/pos` | `SaleController@create` | `pos/POS` |
| Sale Returns | Sales | `sales.returns.index` | `/sales/returns` | `SaleReturnController@index` | returns pages |
| Purchase List | Purchases | `purchases.index` | `/purchases` | `PurchaseController@index` | `purchases/Purchases` |
| Create Purchase | Purchases | `purchases.create` | `/purchases/new` | `PurchaseController@create` | `purchases/Create` |
| Purchase Returns | Purchases | `purchases.returns.index` | `/purchases/returns` | `PurchaseReturnController@index` | returns pages |
| Payments | operational | `payments.index` | `/payments` | `PaymentController@index` | `payments/Payments` |
| Expense List | Expenses | `expenses.index` | `/expenses` | `ExpenseController@index` | `expenses/ExpenseList` |
| Add Expense | Expenses | `expenses.create` | `/expenses/new` | `ExpenseController@create` | `expenses/ExpenseForm` |
| Expense Categories | Expenses | `expenses.categories` | `/expenses/categories` | `ExpenseController@listCategories` | `expenses/ExpenseCategories` |
| Contacts | operational | `contacts.index` | `/contacts` | `ContactController@index` | `contacts/ContactsList` |
| Reports | operational | `reports.index` | `/reports` | `ReportController@index` | `reports/ReportsLanding` |
| Day Book / etc. | Reports | `reports.*` | `/reports/*` | `ReportController@*` | `reports/*` |
| Clinic Module | Modules | `clinic.index` | `/clinic` | `ClinicController@index` | `clinic/ClinicPage` |
| Company Profile | SETTINGS | `company.settings` | `/company/settings` | `CompanySettingsController@edit` | `Company/Settings` |
| Users & Employees | SETTINGS | `company.employees.index` | `/company/employees` | `CompanyEmployeeController@index` | `Company/Employees` |
| Sales Commission Rules | SETTINGS | `company.commission-rules.index` | `/company/commission-rules` | `CommissionRuleController@index` | `Company/CommissionRules` |
| Commission Settings | SETTINGS | `company.commission-settings.edit` | `/company/commission-settings` | `CommissionSettingsController@edit` | `Company/CommissionSettings` |
| My Commission | UTILITIES | `company.commissions.mine` | `/company/commissions/mine` | `CommissionController@mine` | `Company/Commissions/Mine` |
| Commission Calculator | UTILITIES | `company.commissions.calculator` | `/company/commissions/calculator` | `CommissionController@calculator` | `Company/Commissions/Calculator` |
| Commission History | UTILITIES | `company.commissions.index` | `/company/commissions` | `CommissionController@index` | `Company/Commissions/History` |
| Recycle Bin | company sidebar | `utilities.recycle-bin` | `/utilities/recycle-bin` | `RecycleBinController@index` | `utilities/RecycleBin` |
| Workspace Home | workspace | `workspace.index` | `/workspace` | `WorkspaceController@index` | `Workspace/Index` |
| Team | workspace | `organization.members.index` | `/organization/members` | `OrganizationMemberController@index` | `Organization/Members` |
| Activity | workspace | `organization.audit` | `/organization/audit` | `OrganizationAuditController@index` | `Organization/AuditLog` |
| Business | workspace | `organization.index` | `/organization` | `OrganizationController@index` | `Organization/Overview` |
| Products | workspace | `workspace.catalog.products.index` | `/workspace/catalog/products` | `OrganizationCatalogController@index` | `inventory/ProductList` (re-export) |
| Businesses | workspace System card | `platform.organizations.index` | `/platform/organizations` | `PlatformOrganizationController@index` | `Platform/Organizations` |
| Companies | workspace System card | `platform.companies.index` | `/platform/companies` | `GlobalCompanyController@index` | `Platform/Companies` |
| Users | workspace System card | `platform.users.index` | `/platform/users` | `GlobalUserController@index` | `Platform/Users` |
| Super admins | workspace System card | `platform.admins.index` | `/platform/admins` | `PlatformAdminController@index` | `Platform/Admins` |
| System health | UserMenu / System card | `utilities.system-health` | `/utilities/system-health` | `SystemHealthController@index` | `utilities/SystemHealth` |
| Profile | UserMenu | `profile.edit` | `/profile` | `ProfileController@edit` | `Profile/Edit` |

---

## 5. Existing user workflows (actual, traced)

### A. Administrator — commission cycle

1. Dashboard (company ERP).
2. Sidebar **SETTINGS → Sales Commission Rules**: create a rule (employee, type, rate, start/end).
3. Sidebar **SETTINGS → Commission Settings**: confirm enabled/approval (or skip).
4. Sidebar **UTILITIES → Commission Calculator**: pick employee/dates, Calculate (preview), Save.
5. Redirect to **Commission detail**: Approve (if approval required).
6. Same detail page: choose method, Mark paid (creates the payout ledger transaction).
7. Optional: **UTILITIES → Commission History** to find past calculations.

Screens visited: 4–5. Sidebar transitions: two separate groups, each below the operational list. The detail page correctly consolidates approve/void/pay/adjust; the fragmentation is in *configuration vs calculation* being split across unrelated groups with two different labels (“Rules” vs “Settings”) and a third list (“History”).

### B. Administrator — employee setup

1. **SETTINGS → Users & Employees** (invite/role/status).
2. Row **Capabilities** → toggle permission overrides.
3. **SETTINGS → Sales Commission Rules** → add rate.
Screens: 3. Capabilities is a detail page, correctly not a sidebar item.

### C. Salesman

1. Login → company ERP (single company).
2. Visible sidebar: Home, Inventory, Sales, Contacts, **UTILITIES → My Commission**.
3. Mobile: bottom bar Home/Inventory/POS/Sales/More; More shows only Contacts for this role (Reports/Payments/Expenses/Clinic/Settings filtered out).
4. My Commission shows own calculations and paid/pending totals.

No broken access; however “More” remains visible with a single item, and employer administration is entirely absent (correct).

### D. Super admin

1. Login → `/workspace` (platform admins are routed here).
2. Workspace hub shows company launcher plus **System** cards.
3. `/platform/companies` (or another platform page): workspace nav shows only Home; no System item, no active tab, no sibling links.
4. Return via Home; utilities like Audit Log and Backup have no entry at all.

Screens: 3–5 typical; navigation context collapses after step 3.

---

## 6. Sidebar and navigation defects

Severity: Critical = broken nav / inaccessible functionality / authorization; High = major IA problem or confusing workflow; Medium = excessive/duplicated navigation; Low = visual/interaction inconsistency. “Verified” = read directly from the implementation.

| ID | Area | Existing behavior | Problem | Evidence | Severity | Recommendation |
| --- | --- | --- | --- | --- | --- | --- |
| N1 | Installation settings | `/settings` uses `SettingsLayout` whose only links are Overview and About; nothing anywhere links to `/settings` | Settings dashboard, backup/restore, users/permissions stubs, global business/receipt pages are unreachable from the UI | `SettingsComponents.tsx:7-9`; `settings/Index.tsx:15-17`; frontend search found no `/settings` link outside settings pages; `routes/web.php:413-433` | High | Add a System hub entry for platform admins; retire legacy duplicates |
| N2 | Platform console | Platform pages render `WorkspaceLayout`; nav has Home/Team/Activity/Business/Products only | No persistent platform nav, no active state, no sibling navigation; back to platform only via Home | `app.tsx:40-48`; `WorkspaceLayout.tsx:19-29`; `Workspace/Index.tsx:386-390` | High | Add a “System” nav section when `auth.user.is_platform_admin`; or a dedicated System hub |
| N3 | Commission IA | 5 commission links in sidebar (My Commission, Calculator, History, Rules, Settings) across 2 groups | A supporting utility appears as a major module; 7 of 17 admin rows are commission-related | `Sidebar.tsx:289-339` | High | One commission operations destination + configuration under Settings |
| N4 | Reports | Sidebar lists 7 reports; Reports landing lists 8, with only partial overlap | Cash Flow, Balance Sheet, Party only on landing; Financial Overview, Product Ledger only in sidebar; users cannot discover a consistent set | `Sidebar.tsx:228-234`; `ReportsLanding.tsx:19-46` | High | Make the landing page canonical; sidebar links a safe subset |
| N5 | Commission active state | `navLinkClass` treats any href as prefix; History href `/company/commissions` | On Calculator and My Commission, **both** the item and Commission History highlight | `Sidebar.tsx:50-55`, `57-63`, `333-335` | Medium | Use exact matching for index routes |
| N6 | Duplicate destination | `/organization/companies` calls `CompanyManagementController@index`, which delegates to the Workspace hub | Same screen under a second URL; workspace nav shows no active item there | `CompanyManagementController.php:31-35`; `routes/web.php:110` | Medium | Redirect to `/workspace` or give it a real, distinct screen |
| N7 | Settings page as hub | Company Settings renders 4 link cards to Employees, Rules, Commission Settings, History and then the full form | The screen is simultaneously a form and a mini-navigation, duplicating the sidebar | `Company/Settings.tsx:69-89` | Medium | Accept this **only** after collapsing the sidebar into hubs |
| N8 | Mobile | Bottom bar + More sheet + drawer expose different subsets; More has no Workspace/Employees/Commissions/Profile/Purchases; More remains with one item | Two navigation systems, inconsistent destinations, hierarchy lost on phones | `BottomNav.tsx:38-45`, `61-77`; `AppLayout.tsx:40-60` | Medium | One mobile model: bottom bar for operational, drawer/hub for administration |
| N9 | Terminology | Organization page “Business”, platform “Businesses”, company settings “Business details”, nav “Company Profile”, members page “People”, nav “Team”, employees page “Employees”, nav “Users & Employees” | The same concepts carry different labels in adjacent screens | `Organization/Overview.tsx` (title Business); `Platform/Organizations.tsx` (Businesses); `Sidebar.tsx:295,301`; `Members.tsx:93`; `Employees.tsx:59`; `Company/Settings.tsx:92` | Medium | Pick canonical: Organization, Company, Team/Member, Employee |
| N10 | Settings shell | `settings/*` pages use `WorkspaceLayout` **and** an inner `SettingsLayout` with fixed height | Double navigation and `calc(100vh - 57px)` inside a shell that already has a 56px header plus nav row (nested scroll/clipping risk) | `app.tsx:40-48`; `SettingsComponents.tsx:40` | Medium | One shell for settings pages |
| N11 | Settings hub links | Company Settings cards are unconditional | A `settings.view`-only user sees links to `employees.manage` / `commissions.manage` that may 403; save bar is shown regardless of `settings.manage` | `Company/Settings.tsx:69-74`; route split `routes/web.php:165-168` | Medium | Gate links and save by capability |
| N12 | Commission config split | `Commission Settings` is a separate page with two toggles; Commission Rules is the adjacent config page; page title is “Sales Commission” while nav says “Commission Settings” | Two config destinations and three different labels for one concern | `Company/CommissionSettings.tsx:16,23`; `Sidebar.tsx:304-315` | Medium | Merge settings into Commission Rules |
| N13 | My Commission | Shown to `commissions.manage` users too | Managers get a third commission list (History already filters); active-state ambiguity | `Sidebar.tsx:319-325` | Medium | Show only when the user cannot manage commissions, or move to Profile |
| N14 | Utilities placement | Recycle Bin sits in the company sidebar; Audit Log and System Health are platform utilities with no company placement | Platform-only tools mixed into operational navigation; two utilities unreachable | `Sidebar.tsx:341-349`; UserMenu `:91`; routes `:435-440` | Medium | Group platform utilities under System; keep Recycle Bin there |
| N15 | Workspace nav coverage | Invitations and Companies are absent; Invitations has no active state | Users must discover them through a button/hub card | `WorkspaceLayout.tsx:19-29`; `Members.tsx:104` | Low | Add Team sub-tabs or a Team hub |
| N16 | Dead controls | Header search box with ⌘K hint and notification bell have no handlers | Controls imply navigation/search that does nothing | `Header.tsx:56-59`, `121-122` | Low | Implement or remove |
| N17 | Menu implementation | Sidebar is hard-coded JSX; `sidebarNav` in `data/dashboard.ts` is unused; `mobileNav` is partly used | Every menu change touches JSX; config and reality drift | `Sidebar.tsx:19` (imports only `modules`); `data/dashboard.ts:54-103` | Low | One menu source, or accept inline and delete the unused config |
| N18 | Sidebar footer | Shows avatar/name/platform role while Header UserMenu shows the same identity | Redundant identity surface; company role not shown | `Sidebar.tsx:351-363`; `Header.tsx:131-133` | Low | Keep one identity surface |
| N19 | Modules group | “Modules” group exists for a single Clinic module | Extra nesting for one item, above Settings | `Sidebar.tsx:255-287`; `data/dashboard.ts:105-112` | Low | Only group when more than one module |
| N20 | Utility labels | “Settings” is a text heading, not a clickable destination; “Utilities” likewise | Users cannot open an overview; the headings look like disabled links | `Sidebar.tsx:291`, `321` | Medium | Make both headings real hub destinations |

No verified broken link was found inside the sidebar: every rendered href resolves to a registered route. The problem is discoverability and duplication, not 404s.

### 6.1 Verified vs subjective

Verified defects: N1–N7, N10–N14, N16, N17, N19, N20 (code-level evidence above).
Subjective UX observations: N8 scale, N9 severity, N15 discoverability, N18 redundancy, “sidebar feels too tall”.

---

## 7. Settings and utilities assessment

### 7.1 Settings today

- **Company settings are well-scoped but presented as four sidebar links** (Company Profile, Employees, Commission Rules, Commission Settings) rather than one destination.
- The Company Settings page itself contains everything a company admin needs (business details, money/dates, receipts, POS defaults, stock, numbering) — it is the right hub, but its top 4-card grid duplicates the sidebar.
- **Installation settings are a separate, mostly dead area**: `/settings` (Overview + About only), `/settings/business`, `/settings/receipt`, `/settings/users`, `/settings/permissions`, `/settings/backup`. Only platform admins can enter (`settings.access`), but nothing links there.
- Global `settings/business` and `settings/receipt` overlap organization and company configuration. The code comment says company operational settings “must not be duplicated here,” yet those legacy pages still exist.
- `settings/users` and `settings/permissions` are intentional stubs (501 on mutation) and should not appear in navigation.
- Backup/restore is fully implemented but deliberately not advertised (comment in `settings/Index.tsx`); that is a product decision that should be stated, otherwise it is invisible infrastructure.

### 7.2 Utilities today

- “Utilities” in the company sidebar contains three commission links and nothing else.
- Recycle Bin is labelled as a platform lifecycle tool but placed at the bottom of the company sidebar.
- Audit Log and System Health routes exist; only System Health has an entry (UserMenu, workspace System card).
- The sidebar’s “Utilities” heading is not clickable; there is no utility index page.
- Result: utilities are not a group; they are loose rows at two different levels of the app.

### 7.3 Recommendation

Turn both headings into real hubs:

- `/company/settings` — already exists; make it the Settings hub with cards filtered by permission, plus the company configuration form.
- `/company/utilities` (new index only) — card grid: Commissions, Recycle Bin (platform), Audit Log (platform), System Health (platform). No financial or permission behaviour changes.

---

## 8. Commission screen assessment

| Screen | What it uniquely does | Necessary? | Duplicate / fragmentation | Recommendation |
| --- | --- | --- | --- | --- |
| Commission Rules | Date-effective rates per employee; overlap enforcement | Yes | Adjacent to Commission Settings | Keep under Settings; absorb settings toggles |
| Commission Settings | `enabled`, `approval_required` | Yes functionally, weak as a page | Duplicates Rules’ config surface | Merge into Rules page or Settings hub |
| Calculator | Preview eligible sales, excluded rows, save calculation | Yes as a workflow | Separate destination from History; save redirects to detail | Make a tab within Commissions |
| History | List/filter calculations, open detail | Yes | No | Becomes the Commissions landing (History tab) |
| Detail | Entries, adjustments, approve, void, pay | Yes | No | Keep; this is the action and `commissions.payout` boundary |
| My Commission | Personal totals and records | Yes for salesmen | For managers it duplicates History filtered to self | Show only without `commissions.manage` |

What must remain separate regardless of UI:

- **Configuration** (`commissions.manage` on rules/settings) from **calculation** (still manage) from **payout** (`commissions.payout` on the pay action).
- **Detail** from **list**, because approve/pay/void/adjust are state-changing and permission-bearing.
- **Personal view** (`commissions.view`) from **company-wide view** (`commissions.manage`).

What can reasonably merge in the UI without touching permissions:

- Calculator as a tab of Commissions (History default).
- Commission Settings into Commission Rules.
- My Commission into a tab/segment for users without manage.

---

## 9. Redundant or overlapping functionality

| Overlap | Evidence | Assessment |
| --- | --- | --- |
| `/organization/companies` vs `/workspace` | `CompanyManagementController@index` calls the hub | Exact duplicate destination; keep one |
| Company Settings cards vs sidebar Settings links | `Company/Settings.tsx:69-89` vs `Sidebar.tsx:289-315` | Same four destinations twice |
| Commission Settings vs Commission Rules | `CommissionSettingsController` (2 toggles) vs `CommissionRuleController` | One configuration concern split in two |
| Calculator vs History | `Company/Commissions/Calculator.tsx`, `History.tsx` | Same workflow, two destinations |
| My Commission vs History | `mine()` filters by user; `index()` lists all | Overlap for managers only |
| Reports landing vs sidebar | 8 cards vs 7 links, partial overlap | Two competing information architectures |
| Organization Activity vs utilities Audit Log | `Organization/AuditLog` (“Activity History”) vs `utilities/AuditLog` (“Audit Log”) | Different scopes, indistinguishable labels |
| Legacy settings Business/Receipt vs org/company forms | `settings/Business.tsx`, `settings/Receipt.tsx` vs `Organization/Overview.tsx`, `Company/Settings.tsx` | Legacy duplicates, unreachable |
| Workspace catalog vs Inventory products | `Workspace/Catalog/Index.tsx` re-exports `inventory/ProductList` | Shared UI for organization templates vs company stock; label “Products” vs “Inventory” hides the scope difference |
| Organization invites vs Company employee invites | Organization Invitations vs Company Employees | Different scope (org membership vs company access) but the same word “invite” |

---

## 10. Alternative information architectures

### Option A — Operational sidebar + two hubs (recommended)

**Company sidebar**

```text
Home
Inventory
Sales
  Sales List
  Create Sale (POS)
  Sale Returns
Purchases
  Purchase List
  Create Purchase
  Purchase Returns
Payments
Expenses
  Expense List
  Add Expense
  Expense Categories
Contacts
Reports
Modules
  Clinic
────────────
Settings            → /company/settings (hub)
Utilities           → /company/utilities (hub)
```

**Settings hub contents**

- Company profile and company configuration (business details, money/dates, receipts, POS, stock, numbering) — existing form.
- Users & Employees (existing page).
- Employee capabilities remains a row-level detail, not a nav item.
- Commission Rules (existing page) with the two Commission Settings toggles merged in.
- Later slots (not in scope): company-level integrations.

**Utilities hub contents**

- Commissions → one page with tabs: **History** (default) and **Calculate**; rows open the existing detail page.
- My Commission (only for users without `commissions.manage`; or a tab in Commissions).
- Recycle Bin (only platform admins).
- Audit Log (only platform admins).
- System Health (only platform admins).

**Commission organization**

- Configuration: Settings → Commission Rules (with enable/approval).
- Operations: Utilities → Commissions (History + Calculate tabs) → Detail (approve/void/pay/adjust).
- Personal: My Commission for non-managers.

**Company vs platform**

- Company ERP remains operational.
- Workspace remains the organization/company launcher.
- Add a persistent **System** entry to the workspace nav when `is_platform_admin`, opening a System hub (Businesses, Companies, Users, Super admins, Audit Log, System Health, Backup & Restore, About). Platform pages then highlight System and have sibling navigation.

**Desktop / mobile**

- Desktop: 11 sidebar rows instead of 17; both hubs are real destinations.
- Mobile: bottom bar unchanged (Home/Inventory/POS/Sales/More); More shows the two hub entries plus Contacts/Reports etc.; drawer remains a full fallback.

| Criterion | Result |
| --- | --- |
| Screens required | No new operational screens; one new Utilities index; System hub can be a section of `/settings` or `/workspace` |
| Navigation complexity | Low; 2 hubs replace 9 loose links |
| Route/permission impact | None; all routes kept; hub links gated by existing permissions |
| Migration effort | Low–medium (sidebar edit + hub pages + commission tabs) |
| Risk of hiding functionality | Low, provided System link is added for platform admins |

### Option B — Single top-level Commissions module

**Sidebar**

```text
Home, Inventory, Sales, Purchases, Payments, Expenses, Contacts, Reports, Modules
────────────
Commissions        → tabs: History | Calculate | Rules | Settings
Settings           → hub: Company, Users & Employees
Utilities          → hub: Recycle Bin, Audit Log, System Health
```

- **Advantages:** one obvious place for everything commission; fewer sidebar rows; no ambiguity about where to configure vs calculate.
- **Disadvantages:** elevates a supporting utility to a top-level module (contrary to the stated intent); mixes configuration and payout actions in one surface with different permissions (`commissions.manage` vs `commissions.payout`); salesmen would see a reduced version of a module they cannot configure.
- **Screens:** 2 (Commissions workspace + Detail) plus Settings/Utilities hubs.
- **Complexity/migration:** medium; tabs plus role-aware tab visibility; keep all endpoints.
- **Risk:** hides Rules from administrators who look under Settings.

### Option C — Workspace/System owns all administration

**Company sidebar**

```text
Home, Inventory, Sales, Purchases, Payments, Expenses, Contacts, Reports, Modules → Clinic
```

All administration moves to `/workspace` (Team, Settings, Commissions, Catalog) and `/system` (platform). 

- **Advantages:** strongest separation of daily operations from administration; smallest operational sidebar; matches the earlier “three experiences” intent.
- **Disadvantages:** every settings or commission task leaves the company context; company settings require an active company while workspace permits organization-only sessions; mobile adds a context jump; highest migration and discoverability risk.
- **Screens:** same screens, new homes; platform needs a real System layout.
- **Complexity/migration:** high; touches layout resolution, links, tests and user expectations.
- **Risk:** admins lose the “current company” mental model while configuring company-scoped commission rules.

### Recommendation

**Option A.** It matches the observed architecture (company settings page already exists and is complete), removes duplication without moving a single route, preserves the existing permission boundaries (`manage` vs `payout` vs `view`), and gives platform administration the missing persistent home. Option B is a reasonable later step only if commission volume grows enough to justify a top-level module; Option C should be considered only with a deliberate product decision to move administration out of the ERP.

---

## 11. Recommended information architecture (final tree)

```text
COMPANY ERP (desktop sidebar)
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
├── Reports                      (landing is canonical; sidebar shows 4–6 top reports)
├── Modules
│   └── Clinic
├── Settings                     → Settings hub
│   ├── Company Profile & Preferences
│   ├── Users & Employees
│   └── Sales Commission Rules (includes enable/approval)
└── Utilities                    → Utilities hub
    ├── Commissions              → History | Calculate
    ├── My Commission            (only without commissions.manage)
    ├── Recycle Bin              (platform admin)
    ├── Audit Log                (platform admin)
    └── System Health            (platform admin)

WORKSPACE (organization / launcher)
├── Home
├── Team            (People, Invitations as sub-tabs)
├── Activity
├── Business
├── Products
└── System          (platform admins only)
    ├── Businesses
    ├── Companies
    ├── Users
    ├── Super admins
    ├── Audit Log
    ├── System Health
    ├── Backup & Restore
    └── About System

MOBILE
Bottom bar: Home | Inventory | POS | Sales | More
More: Payments, Expenses, Contacts, Reports, Clinic, Settings, Utilities
Drawer: full company sidebar (fallback)
```

---

## 12. Migration considerations (when approved)

1. **No route moves required for Option A.** Keep every existing route for bookmarks, tests and deep links.
2. **Create two hub destinations** (Utilities index; System hub) and make the existing text headings clickable.
3. **Fix active-state matching first**: exact match for `/company/commissions`; prefix match only for nested sections. This is a two-line change with immediate clarity benefit.
4. **Commission tabs**: render History/Calculator inside the existing `/company/commissions` page with the URL preserved (query or nested routes). Keep `/company/commissions/calculator` working as a redirect or the same component.
5. **Merge Commission Settings into Rules** behind the same `commissions.manage` gate; keep the PUT endpoint until the old page is retired.
6. **Platform System**: add the nav section conditioned on `is_platform_admin`; gate each link with its existing gate (`platform.organizations.provision`, `platform.admin`, `utilities.access`, `settings.access`). Do not broaden access.
7. **Mobile**: make the More sheet mirror the hubs; do not remove the drawer until the hubs cover every destination.
8. **Legacy settings**: add explicit redirects from `/settings/business` and `/settings/receipt` only after product confirmation; leave Backup reachable from System if platform staff need it. Remove the users/permissions stubs from any future nav.
9. **Terminology pass**: choose Organization (tenant), Company (operating business), Team/Member (organization people), Employee (company access), and use those words consistently in labels, titles and empty states.
10. **Remove the duplicate `/organization/companies` destination** by redirecting to `/workspace` (same controller/render today).
11. **Settings shell**: when settings pages are opened from the System hub, render one shell; remove the inner fixed-height layout.

---

## 13. Risks and unresolved questions

**Risks if Option A is implemented naively**

- Hiding links without a System entry would make backup and audit *less* accessible than today. Add System before collapsing.
- Merging commission screens must not change preview/save/approve/pay endpoints or `commissions.payout` enforcement.
- Collapsing Settings could hide company configuration from admins who expect a “Settings” sidebar item; the hub label must remain visible.
- Active-state fixes can silently change highlight behavior for nested routes; test `/company/commissions`, `/mine`, `/calculator`, `/company/employees/{id}/capabilities`, `/sales/pos`.
- Mobile users already rely on the drawer; changing the More sheet without a full fallback can strand administrators.

**Unresolved questions**

1. Is `/settings` still a supported installation area, or is it legacy that should be retired? The code comment says Backup is intentionally unadvertised; that suggests a deliberate product decision not documented elsewhere.
2. Should global `settings/business` and `settings/receipt` be deleted or redirected to organization/company settings?
3. Should platform administrators see the company Recycle Bin inside the company sidebar, or only under System? It operates on company records but is gated by a platform permission.
4. Should “Modules” exist with one module, or should Clinic be a top-level operational item until a second module ships?
5. Should the workspace nav own Invitations/Companies, or should the hub cards remain the only entry (current behavior)?
6. Should commission configuration live under Settings or inside a single Commissions module? This audit recommends Settings; it is a product decision, not a technical constraint.
7. What is the canonical user-facing term set? Current copy mixes Business, Organization, Company, Team, People, Members, Users and Employees.
8. Mobile administration expectations: should admins be able to manage employees and commissions from the bottom bar, or is the drawer acceptable?

---

## Appendix A — Evidence and limitations

**Method.** Read the actual navigation components, layouts, routes, controllers and pages; ran `php artisan route:list --except-vendor`; traced rendered structure from the Inertia page resolver; confirmed every sidebar href maps to a registered route. Working tree was not modified; the only file written by this audit is this report.

**Visual evidence.** No authenticated screenshots were captured. Capturing them would require either existing credentials (not available to this session) or creating/modifying a user, which this audit forbids. The findings above are based on the rendered component tree, route middleware, Inertia layout resolution (`app.tsx`) and page markup rather than pixel inspection. This limitation affects only subjective spacing/visual-weight observations, not the route, grouping, permission or duplication findings.

**Key files**

- `resources/js/layouts/Sidebar.tsx`, `BottomNav.tsx`, `Header.tsx`, `AppLayout.tsx`, `WorkspaceLayout.tsx`
- `resources/js/app.tsx`
- `resources/js/features/navigation/UserMenu.tsx`
- `resources/js/components/CompanySwitcher.tsx`
- `resources/js/Pages/Workspace/Index.tsx`
- `resources/js/Pages/Organization/*`, `Platform/*`, `settings/*`, `utilities/*`
- `resources/js/Pages/Company/Settings.tsx`, `Employees.tsx`, `EmployeeCapabilities.tsx`, `CommissionRules.tsx`, `CommissionSettings.tsx`, `Commissions/*`
- `resources/js/Pages/reports/ReportsLanding.tsx`
- `resources/js/Pages/components/SettingsComponents.tsx`
- `routes/web.php`
- `app/Http/Controllers/WorkspaceController.php`, `CompanyManagementController.php`, `SettingsController.php`, `UserAdministrationController.php`, `Commission*Controller.php`
- `app/Http/Middleware/HandleInertiaRequests.php`
- `app/Domains/Authorization/CompanyRolePermissionMap.php`, `PermissionCatalog.php`

**Route/permission facts used**

- Company operational routes are under `auth` + `company.required` + `company.permission:*` (`routes/web.php` lines 160–399).
- Organization routes require `organization.required` + `organization.admin` (line 76).
- Platform pages: organizations requires `platform.organizations.provision`; companies/users/admins require `platform.admin` (lines 128–143, 401–408).
- Installation settings require `settings.access` (line 413); utilities require `utilities.access` (line 435).
- All platform permissions are currently granted to every platform admin (`AuthorizationService::platformAllows`), so the workspace System cards do not create a partial-platform 403 today.

**Audit closure**

- Every relevant navigation item was traced to a route, controller and page.
- Every in-scope screen was inspected at source level; operational sub-screens not in the sidebar were checked for reachability through their modules.
- Commission dependencies and permission boundaries are documented above.
- Desktop, mobile, workspace and platform navigation were compared.
- A recommended hierarchy is documented; no application functionality was changed.
