# Invenos Settings Architecture Audit

**Status:** Original read-only audit; ownership resolved and duplicate surfaces removed (2026-11-19)  
**Date:** 2026-11-05 (audit), 2026-11-19 (ownership resolution)  
**Scope:** Existing settings routes, pages, services, persistence, authorization, company isolation, previous Settings implementation, new company Settings boundary, and future ownership  
**Primary evidence:** Current repository plus `git show 7ad87e9` for the pre-Workspace state

> This report uses **verified** repository facts. Where behavior was not verified, it is marked **unverified**. No missing setting is presented as implemented.

---

## 0. Ownership resolution (2026-11-19)

The ownership question raised in this audit is now decided, and the duplicate screens are removed.

### Precedence

| Layer | Store | Scope | Role |
| --- | --- | --- | --- |
| Company | `company_settings.company_id` | One row per company | **Authoritative.** Edited at `/company/settings` |
| Installation | `settings` (single row) | Whole installation | **Fallback defaults only.** `CompanySettingService::defaults()` derives from it |

Rules:

- A company that has saved settings reads and writes only its own row.
- A company that has never saved settings resolves values from the installation defaults. This is how new companies work today.
- `sales.invoice_prefix` and `pos.*` are read from the company row (`CreateSaleRequest`, `SaleController`, `PurchaseController`).
- `business.timezone` and `business.business_name` on the installation row are still read by `DateRangeResolver` and `RestoreService` respectively; they are infrastructure defaults, not company behaviour.
- `backup` is installation-only. `CompanySettingService::defaults()` deliberately unsets it, so no company can own a backup configuration.

### Removed from the workspace

These were shown as if they were business settings but are not business-scoped:

- `/settings` — now lists only **About System**. Business and Receipt tiles removed.
- `/settings/business`, `/settings/receipt` — routes retained for support/CLI and login branding, no longer linked. `BrandingController` still serves login branding from `business`.
- `/settings/backup` — **Backup & Restore removed from the UI entirely.** The `Backup` model has no company or organization column and the service dumps the whole database, so it is installation infrastructure. Route, controller and scheduler commands are untouched.
- `/utilities/audit-log` — removed from workspace navigation; it duplicates the organization-scoped **Activity** page for the same `audit_logs` rows. Route kept because isolation tests rely on it being organization-scoped.
- `/utilities/recycle-bin` — moved to the **company ERP** sidebar. Its contents (`Sale`, `PurchaseBill`, `Product`, `Contact`) are all `BelongsToCompany`, so it belongs to a company, not to the installation.

---

## 1. Executive Summary

Invenos currently has **three different settings implementations** with different ownership and persistence:

1. **Global settings** — a single-row `settings` table exposed through `/settings/*`, now protected by the platform `settings.access` gate.
2. **Frontend mock settings** — an in-memory store in `resources/js/data/settings.ts`, used by POS, Inventory, Sales, and Purchases settings pages, plus some transaction/formatting helpers. Changes are not persisted to the server.
3. **Organization settings** — a JSON `settings` column on `organizations`, edited through the organization profile page and used only for organization profile/default fields.

There is also a newly added **company-scoped Settings placeholder** at `/company/settings`. It has no settings data, no settings authorization, and no functionality.

The central architectural problem is **ownership**, not missing UI:

- Business profile, POS, inventory, sales, purchase, and receipt settings are conceptually **company settings**, but currently live in **global platform settings** or in a **browser-only mock store**.
- Platform settings are correctly platform-admin only, but the global row contains values that are used by company operations across all companies.
- Company ERP has a Settings entry, but the old Settings pages were not actually company-scoped.
- Account/profile settings do not exist as a working route/page.
- Organization settings exist but are not connected to company operations or company settings defaults.
- Duplicate and orphaned settings functionality exists (`BrandingController`, settings users/permissions placeholders, stale About System, local mock store).

No application code should be changed until the ownership decision is approved. The recommended direction is to preserve the existing global settings as a temporary platform fallback, then introduce a company-scoped settings store and migrate business/operational settings into Company ERP incrementally.

### First implementation increment applied (2026-11-05)

The first approved slice is now implemented:

- Company settings are stored in `company_settings` per company.
- Company admins can manage Business details, Money and dates, and Receipts under `/company/settings`.
- `settings.view` / `settings.manage` are company permissions; Manager and Cashier do not receive them.
- Invoices, purchases, payments, stock reports, and report PDFs read active company settings.
- Backup schedule settings now persist through `PUT /settings`.
- Global Platform Settings remain unchanged and platform-only.

Still deferred: Account/Profile settings, BrandingController cleanup, Users/Permissions placeholder cleanup, and About System replacement.

### Second implementation increment applied (2026-11-06)

- Company Settings now includes **Point of sale**, **Stock**, **Sales numbering**, and **Purchase numbering**.
- POS uses the company default payment method and hold-sales setting.
- Sale invoice numbers use the company sale prefix server-side.
- Purchase references use the company purchase prefix.
- Stock negative-stock fallback now reads the active company setting; an explicit product override still wins.
- The old platform-only POS, Inventory, Sales, and Purchase settings pages and navigation entries were removed because they only wrote browser-local values.
- `resources/js/data/settings.ts` remains only for legacy formatting/dashboard consumers and is no longer the source for POS, stock, sales, or purchase company settings.

Still deferred from the operational groups: server-generated purchase numbering, receipt size/auto-print consumers, low-stock threshold consumption, and company-specific display formatting.

---

## 2. Existing Settings Inventory

### 2.1 Route and location map

| Setting/Feature | Existing Route | Current Location | Actual Purpose | Data Scope | Authorization | Functional / Persisted | Recommended Domain | Recommendation |
|---|---|---|---|---|---|---|---|---|
| Settings hub | `GET /settings` | Platform Console (`settings/Index.tsx`) | Navigation hub for global settings | Global | `auth + can:settings.access` | UI only; links to settings pages | Platform | KEEP as Platform Settings hub, but remove non-settings entries |
| Business Settings | `GET/PUT /settings/business`; `PUT /settings` | Platform Console (`settings/Business.tsx`, `SettingsController`) | Business name, address, contact, currency, timezone, date/time format, description | Global (`settings.business`) | `auth + settings.access` | Functional; persisted in the single `settings` row | Company (future), currently Platform/global | KEEP temporarily; MOVE to Company Settings after company-scoped storage exists |
| Branding | No registered route; `BrandingController` exists | Orphaned controller/service; tests target `/settings/branding` but the route is absent | Duplicates part of Business Settings: business name/address/phone/email/website/tagline/tax number/logo | Global (`settings.business`) | None at route level; controller absent from `routes/web.php` | Not reachable; backend service is functional if called | Company (future) | CONSOLIDATE into Business Settings; either remove or route deliberately later |
| POS Settings | `GET /settings/pos`; `PUT /settings` | Platform Console (`settings/POS.tsx`) | Default customer, payment method, receipt size, auto-print, images, hold sales, barcode, shortcuts, confirmation, focus | Local browser memory | `auth + settings.access` | UI saves only to `resources/js/data/settings.ts`; not persisted server-side | Company | CONSOLIDATE/MOVE to company settings; do not treat current UI as functional |
| Inventory Settings | `GET /settings/inventory`; `PUT /settings` | Platform Console (`settings/Inventory.tsx`) | Negative stock, low-stock threshold, default unit, SKU, barcode, valuation | Local browser memory | `auth + settings.access` | UI saves only locally; backend does read `settings.inventory.allow_negative_stock` from the global row | Company | CONSOLIDATE/MOVE; wire defaults to company settings |
| Sales Settings | `GET /settings/sales`; `PUT /settings` | Platform Console (`settings/Sales.tsx`) | Invoice prefix/format, default tax/discount, price override, backdating, rounding, drafts | Local browser memory | `auth + settings.access` | UI saves only locally; backend invoice numbers are supplied by the transaction request and do not read this group | Company | CONSOLIDATE/MOVE; do not claim current values affect invoices |
| Purchase Settings | `GET /settings/purchases`; `PUT /settings` | Platform Console (`settings/Purchases.tsx`) | Purchase prefix/format, cost update, default supplier, backdating, supplier requirement | Local browser memory | `auth + settings.access` | UI saves only locally; no backend consumption found | Company | CONSOLIDATE/MOVE |
| Receipt Settings | `GET /settings/receipt`; `PUT /settings` | Platform Console (`settings/Receipt.tsx`) | Document titles, business-party visibility, item columns, totals, footer, signatures, paper size, print options | Global (`settings.receipt`) | `auth + settings.access` | Functional and persisted; consumed by invoice PDF and print views | Company (future), currently Platform/global | KEEP temporarily; MOVE to Company Settings; remove unused keys after verification |
| Backup & Restore | `/settings/backup` pages and `/settings/backup/*` actions | Platform Console (`BackupController`, `BackupRestore.tsx`) | Create/verify/download/restore backups; automatic backup schedule settings | Global backup configuration; backup files in storage | `auth + settings.access` | Backup actions functional; automatic backup settings are read from `settings.backup` but saving `{ backup }` is dropped by `UpdateSettingsData` | Platform | KEEP in Platform Console; fix persistence bug before treating schedule as functional |
| About System | `GET /settings/about` | Platform Console (`settings/AboutSystem.tsx`) | Static application/version/tech/status display | None | `auth + settings.access` | Static; contains stale mock data (“In-Memory (Mock)”, “React Router v7”, “Single User”) | Platform | REMOVE from Settings or replace with real system information; not a setting |
| Users | `GET /settings/users`; POST/PUT mutations | Platform Console placeholder (`settings/UsersUnavailable.tsx`) | Redirects conceptually to organization members/invitations | None | `auth + settings.access` | Read placeholder; mutations return 501 | Business Group (People), not Settings | REMOVE from settings navigation; keep redirect/placeholder only for compatibility |
| Permissions | `GET /settings/permissions`; POST mutation | Same placeholder | Obsolete mock permissions screen | None | `auth + settings.access` | Placeholder; mutation 501 | Business Group (People/Access), not Settings | REMOVE from settings navigation; retain compatibility route only if tests require it |
| Organization profile/settings | `GET/PUT /organization` | Workspace → Group settings (`Organization/Overview.tsx`) | Organization name/legal/contact/status and currency/timezone/date format defaults | Organization (`organizations.settings` JSON) | `organization.required + organization.admin + organization.*` | Functional and persisted; settings are not consumed outside the overview | Business Group | KEEP as Business Group settings; future company defaults may inherit them |
| Company Settings placeholder | `GET /company/settings` | Company ERP (`Company/Settings.tsx`) | Company-scoped boundary/placeholder | Company context only; no data | `auth + company.required`; no settings permission | Placeholder only; no persistence or forms | Company | KEEP as the future Company Settings entry; add authorization and data later |
| Shared `settings` Inertia prop | All Inertia pages | `HandleInertiaRequests` | Shares global `business`, `pos`, `inventory`, `sales`, `purchases`, `receipt`, `backup` values | Global | Auth context; global values exposed to all authenticated pages | Functional read; not editable from Company ERP | Platform/company-aware (future) | INVESTIGATE; replace with scoped props once company settings exist |
| Frontend in-memory settings store | No route | `resources/js/data/settings.ts` | Local defaults/updates for settings pages and transaction/formatting helpers | Browser memory only | None | Not persisted; resets on reload | Company (future) | CONSOLIDATE/REMOVE as a source of truth |
| Account profile/account preferences | No route; `/profile` absent | No page; `ProfileTest` fails | Name/email/account security/personal preferences | User | None implemented | Not functional; password reset/password update routes exist separately | Account | REINTRODUCE after a real profile route/page is approved |
| Legacy company settings redirect | `GET /settings/companies` | Auth-only redirect in `routes/web.php` | Redirects old company management location to `/organization/companies` | Organization | `auth` | Functional redirect | Business Group | KEEP as compatibility redirect; not a Settings feature |
| `settings.access` permission | N/A | `PermissionCatalog` platform permission and `AppServiceProvider` gate | Platform settings authorization | Platform | Platform admin only | Enforced on `/settings/*` | Platform | KEEP; never grant to company roles |

### 2.2 Field inventory by group

The `SettingService::defaults()` global payload contains these groups:

- **business:** business name, currency, currency symbol, timezone, date format, time format, address, phone, email, website, description, logo.
- **pos:** default customer, default payment method, receipt size, auto-print, product images, hold sales, barcode scanner, keyboard shortcuts, delete confirmation, auto-focus barcode.
- **inventory:** negative stock, low-stock threshold, default stock unit, auto SKU, barcode format, default category, valuation method.
- **sales:** invoice prefix, number format, default tax, default discount, price override, backdated sales, rounding, draft sales.
- **purchases:** purchase prefix, number format, auto cost update, default supplier, backdated purchases, supplier requirement.
- **receipt:** document titles, business/party/invoice/item/totals/footer/signature visibility, header/footer/terms, paper size, print date/page numbers.
- **backup:** enabled, frequency, time, timezone, retention counts, encryption.

Only a subset has verified runtime consumers:

- `business.business_name`, `business.address`, `business.phone`, `business.email`, `business.currency`, `business.currency_symbol`, and `business.timezone` are used by shared props, branding/PDF/report/invoice views, and date resolution.
- `receipt.sale_title`, `receipt.footer_text`, and business fields are used by the invoice PDF view.
- `inventory.allow_negative_stock` is read by `InventoryService` as a fallback when a product does not override it.
- `backup.*` is read by backup commands.
- No verified backend consumers were found for the `pos`, `sales`, or `purchases` groups; the settings pages for those groups use the local JavaScript store instead.

---

## 3. Previous vs New Settings

### 3.1 Previous implementation

At `7ad87e9`, the Company sidebar contained a nested **Settings** group:

```text
Settings
├── General
├── Business
├── POS
├── Inventory
├── Sales
├── Purchases
├── Receipt
├── Users & Permissions
├── Backup
└── About
```

The previous routes were under `auth` only, not a platform gate. The previous `SettingsController` was effectively the same as the current controller for Business/Receipt; it did not implement the User/Permissions methods referenced by the old routes.

What was actually working:

- **Business Settings:** backend-persisted global `settings.business`.
- **Receipt Settings:** backend-persisted global `settings.receipt`.
- **Backup:** backend actions and backup files.
- **About:** static page.
- **POS/Inventory/Sales/Purchases settings pages:** UI state backed by `resources/js/data/settings.ts` in memory, not the server.
- **Users & Permissions:** frontend mock page using `resources/js/data/users.ts`; the old route/controller combination was not server-backed and should not be treated as a working settings feature.

### 3.2 New implementation

The Workspace redesign moved `/settings/*` to the Platform Console and added `auth + can:settings.access`. It also added:

- `/company/settings` as a company-scoped placeholder.
- A Company ERP Settings entry pointing to that placeholder.
- Platform settings entries for Settings, Backup, Recycle Bin, System Audit, and System Health.

What changed:

- Company users can no longer access global settings. This is correct for global settings, but there is no company-scoped replacement for Business/Receipt/operational settings.
- The previous Business/Receipt pages are still present and still persist globally, but only platform admins can reach them.
- POS/Inventory/Sales/Purchases pages remain UI-only and are now behind the platform gate, making their local-only behavior even less useful.
- `/settings/users` and `/settings/permissions` are placeholders, not settings.
- `BrandingController` remains unrouted; `/settings/branding` is not available (and its tests fail).

### 3.3 What must be preserved

Do not delete the existing Business and Receipt settings without replacing them. They contain persisted global values used by invoices, reports, and branding. They should be preserved as a temporary platform/global source while company-scoped equivalents are built.

Do not treat the local POS/Inventory/Sales/Purchases pages as persistence. Their current UI is useful as a design reference, but the values are not saved server-side.

Do not restore the old all-authenticated Settings access. The current platform gate is correct for global settings. Company settings need a separate company-scoped route and permission rather than reusing `settings.access`.

---

## 4. Settings Ownership Matrix

| Setting area | Current actual owner | Recommended owner | Notes |
|---|---|---|---|
| Business profile | Global/platform | Company | Company name/contact/legal identity must differ per business |
| Currency/time format | Global + organization JSON | Company, with Business Group defaults | Currently split between global `settings.business` and `organizations.settings` |
| POS behavior | Browser-local mock | Company | Must affect the active company only |
| Inventory defaults | Global fallback + browser-local mock | Company | `allow_negative_stock` already has a global fallback; product-level overrides exist |
| Sales numbering/tax/discount | Browser-local mock | Company | Backend invoice numbers are currently client-supplied |
| Purchase numbering/cost behavior | Browser-local mock | Company | No verified backend consumption |
| Receipt/print layout | Global | Company | Must not let Company A change Company B’s receipts |
| Backup schedule | Global | Platform | Backup is infrastructure-wide; not a company setting |
| About/version | Global static page | Platform | Not a setting; remove or replace with real system info |
| Users & permissions | Platform placeholder | Business Group (People) | Not a settings domain; organization membership owns this |
| Organization profile | Organization JSON | Business Group | Workspace administration |
| Organization default currency/timezone/date format | Organization JSON | Business Group | Future company defaults may inherit these |
| Company Settings placeholder | Company context, no data | Company | Correct entry point; needs data, permissions, and scope |
| Account profile/password/preferences | Missing | Account | Password routes exist; profile route/page does not |
| Platform integrations/global defaults | Global settings | Platform | Must remain platform-admin only |

---

## 5. Keep / Move / Consolidate / Remove

### KEEP

- `GET /settings` as the Platform Settings hub.
- `/settings/business` and `/settings/receipt` **temporarily** as global/platform pages while company-scoped replacements are built.
- `/settings/backup/*` and backup actions in Platform Console.
- `settings.access` platform authorization.
- Organization profile/settings under Workspace.
- `/company/settings` as the company-scoped entry point, retained as a placeholder until company settings are approved.
- Existing persisted global values and the single `settings` row until a migration plan exists.
- Existing `SettingService` semantics temporarily for platform/global settings.

### MOVE

- Business profile, receipt layout, POS, inventory, sales, and purchase settings into Company Settings once a company-scoped store exists.
- Organization currency/timezone/date-format defaults into the Business Group ownership model, with company-level overrides later.
- Account profile/account security into a dedicated Account/Profile area after a real route/page exists.

### CONSOLIDATE

- `BrandingService`/`BrandingController` with Business Settings. Do not maintain two business-profile editors.
- POS/Inventory/Sales/Purchases settings pages with a single server-backed settings source. Remove `resources/js/data/settings.ts` as a source of truth.
- Receipt settings with the company print configuration once scoped.
- `Users & Permissions` with Workspace → People. Remove it from Settings navigation.
- `About System` with real platform/system information or remove it from Settings.

### REMOVE

- `/settings/users` and `/settings/permissions` from Platform Settings navigation. They are not settings, and their mutations are placeholders.
- Stale “About System” mock content (`In-Memory (Mock)`, `React Router v7`, `Single User`) from customer-facing/platform settings.
- The orphaned `BrandingController` route assumption; either route it deliberately or remove it after consolidation.
- The local in-memory `resources/js/data/settings.ts` source of truth after server-backed company settings exist.
- Duplicate settings page entries in `SettingsLayout` if they point to non-functional or platform-inappropriate pages.
- Any claim that POS/Inventory/Sales/Purchases settings currently affect operations.

### REINTRODUCE

- Settings inside Company ERP with actual company-scoped data (the placeholder already establishes the entry).
- Account profile/security/preferences after a real `/profile` or account route is approved.
- Business Group defaults as optional inheritance for company settings, not as company settings themselves.

### DEFER

- Company-scoped storage and forms until the data model/permission design is approved.
- Module-specific settings until there are at least two concrete module needs.
- Notification preferences until notification delivery exists.
- Per-user company preferences until account/company context rules are settled.
- Platform default templates beyond the current global settings.

### INVESTIGATE

- Why `UpdateSettingsData` omits the `backup` group even though `UpdateSettingsRequest` validates it; automatic backup settings save appears to be a no-op.
- Which existing global values are intentionally platform-wide versus accidentally company-wide.
- Whether `settings.business`/`settings.receipt` should be migrated into company rows for existing companies or retained as platform defaults.
- Whether the shared `settings` Inertia prop should be removed from Company pages once company-scoped props exist.
- Whether `AboutSystem` should become a real platform diagnostics page or disappear.

---

## 6. Proposed Company Settings Architecture

### 6.1 Storage

Use a company-scoped settings store. The smallest practical model is:

```text
company_settings
├── id
├── company_id (unique, FK companies)
├── values (JSON)
└── timestamps
```

This mirrors the existing single-row JSON pattern but scopes it to a company. It avoids premature per-key rows and is enough for the current settings groups.

A `CompanySettingService` should own:

- defaults for a company;
- read/merge behavior;
- update behavior;
- cache keyed by company ID;
- explicit `forCompany()` / `findForCompany()` access for platform/admin code.

Do not reuse the global `SettingService` for company values unless it is refactored to accept a company scope. Do not add a second permission framework.

### 6.2 Groups

Recommended company settings groups:

```text
Company Settings
├── Business profile
├── Localization & formatting
├── POS
├── Inventory
├── Sales
├── Purchases
├── Receipt & printing
└── Modules
    └── module-specific settings added incrementally
```

### 6.3 Authorization

- Access requires active company context.
- Viewing company settings should require company membership plus an explicit company settings view permission.
- Updating should require an explicit company settings manage permission; initially Company Admin only.
- Organization/Platform admins must not gain company settings access without company membership.
- Platform `settings.access` must never authorize company settings.
- Do not add the permission until the company settings foundation is approved; the placeholder can remain read-only.

### 6.4 Isolation

- Every read/write must use the active company ID and `CompanyGuard`/company context.
- Company A must never read or update Company B’s settings.
- A global/platform default may seed a company; it must not be read live as the company’s current value.
- Cache keys must include the company ID.
- Company settings must not be stored in the global `settings` table or shared `settings` prop once migrated.

### 6.5 Migration

1. Preserve current global Business/Receipt values.
2. Seed company settings for existing companies from approved global defaults or current values.
3. Move reads to company settings.
4. Keep a platform-level default only where the product explicitly wants global defaults.
5. Remove the global operational groups after all consumers are migrated.

Do not migrate silently without a clear fallback and rollback plan.

---

## 7. Proposed Navigation

### Workspace

No Settings entry. Workspace remains:

```text
Home
Manage Business Group
```

Business Group administration stays in Workspace.

### Company ERP

```text
Settings
├── Company profile
├── Localization
├── POS
├── Inventory
├── Sales
├── Purchases
├── Receipt & printing
└── Modules
```

`/company/settings` remains the entry. It should require company settings authorization once the foundation exists.

### Account

Add a user-menu account entry only after a real page exists:

```text
Account
├── Profile
├── Security / password
└── Personal preferences
```

Password update/reset routes already exist; profile and account preferences do not.

### Platform Console

```text
Settings
├── Global defaults
├── Platform integrations
├── Backup & Restore
└── System information
```

Platform settings must not include company operational settings after migration.

### Business Group

```text
Business Group
├── Businesses
├── People
├── Activity History
└── Group settings
```

Group settings are organization-scoped defaults/profile, not company settings.

---

## 8. Future Settings Roadmap

### Essential foundation

| Setting | Why | Owner | Backend required | Dependencies |
|---|---|---|---|---|
| Company settings store + service | Required for correct ownership and isolation | Company | Yes | Approved schema/permission design |
| Company profile | Company identity must be per business | Company | Yes | Company settings store |
| Localization/currency/formatting | Correct invoices, reports, receipts per company | Company | Yes | Company settings + all formatters |
| Receipt/printing layout | Company-specific branding and legal text | Company | Yes | Company settings + print consumers |
| Company POS/inventory/sales/purchase defaults | Current UI is local-only and not operational | Company | Yes | Company settings + module consumers |
| Account profile | Currently absent; `/profile` tests fail | Account | Yes | Profile route/page/authorization |
| Backup settings persistence | Current save path drops `backup` | Platform | Small fix | Existing backup service |

### Near-term

- Company settings page with category navigation.
- Company defaults inherited from Business Group values.
- Migrate existing global Business/Receipt values.
- Remove the local settings store after migration.
- Add real Account profile and password/security UI.
- Replace static About System with real platform information.

### Future

- Module-specific settings (for example clinic-specific configuration) only when an actual module setting is needed.
- Per-company tax/numbering defaults once invoice numbering is server-driven.
- Notification preferences once notification delivery exists.
- Platform-level default templates only if multiple companies need shared defaults.

### Not recommended

- A settings key for every possible future feature.
- A global settings table with company IDs mixed in.
- Company settings exposed through the platform `settings.access` permission.
- User preferences mixed into company settings.
- New dashboards or settings pages purely to make Settings look complete.
- Reworking M1–M4 context or authorization for this change.

---

## 9. Authorization and Isolation Findings

### Verified strengths

- `/settings/*` is currently protected by `auth + can:settings.access`; platform settings are not exposed to ordinary company users.
- `settings.access` is a platform permission; company role maps keep `settings.access` false.
- Company settings placeholder is inside `company.required`.
- Organization settings routes are protected by organization administration permissions and organization context.
- Backup actions are platform-gated and additionally use `BackupController::ensureAdmin()`.

### Findings

1. **Global settings are shared by every company.** `SettingService` reads one `settings` row and caches it as `app_settings`. Business, receipt, POS, inventory, sales, purchase, and backup values are global. If company users ever edit these, Company A would change Company B’s behavior. Today the edit route is platform-only, but the values still affect every company’s invoices/receipts and the negative-stock fallback.

2. **The shared Inertia `settings` prop exposes global settings on every page.** `HandleInertiaRequests` shares `settings` for all authenticated pages. Company users receive global values even though they cannot edit them. This is not a secret-data leak today, but it is the wrong ownership contract for future company settings.

3. **Company Settings placeholder has no settings permission.** `/company/settings` is available to any company member because it only uses `company.required`. That is harmless while it is a placeholder, but it must not become an editable page without company settings authorization.

4. **`UpdateSettingsRequest::authorize()` returns true.** Authorization currently depends entirely on the route group. That is acceptable while `/settings/*` is platform-gated, but a future company settings endpoint must enforce company membership, company context, and a company settings permission independently.

5. **Backup settings save is broken.** `UpdateSettingsRequest` validates a `backup` array, but `UpdateSettingsData` has no `backup` property and drops it. `SettingService::update()` never receives backup values. The Backup & Restore UI reports success, but automatic backup settings are not persisted.

6. **POS/Inventory/Sales/Purchases settings are not backend settings.** Their pages use `resources/js/data/settings.ts` in memory. The backend `SettingService` defaults exist, but those pages do not save to it. Current UI values disappear on reload and do not configure the active company.

7. **Business/Receipt settings are persisted but incorrectly owned.** They are global and editable only by platform admins. They are used by invoices/receipts/PDFs, so moving them requires migration rather than simple route changes.

8. **Branding is orphaned.** `BrandingController` and `BrandingService` exist, but no route is registered. `BrandingTest` targets `/settings/branding` and fails. The service duplicates Business Settings behavior.

9. **Settings Users/Permissions are not settings.** They are platform placeholders and the mutations return 501. User/permission administration belongs to Business Group People, not Settings.

10. **Account settings are missing.** `/profile` is not registered; `ProfileTest` fails. Password routes exist, but there is no account/profile UI or personal preferences. Do not place account settings in Company Settings.

11. **Organization settings are not consumed.** `organizations.settings` stores currency/timezone/date format, but no verified operational consumer reads them outside the organization overview. They are Business Group defaults, not company settings.

12. **`CompanyScope` has a platform settings bypass.** `settings.*` is in the global-access bypass list because platform settings are intentionally global. Company settings must not reuse that bypass path.

---

## 10. Implementation Roadmap

### Phase 1 — Preserve and stabilize current settings

- Do not remove Business/Receipt settings or their persisted values.
- Fix the backup settings persistence gap (`backup` is dropped by `UpdateSettingsData`) before calling automatic backup settings functional.
- Mark POS/Inventory/Sales/Purchases settings as non-persistent until wired to a backend.
- Keep platform settings platform-only.
- Keep `/company/settings` as a company-scoped placeholder.

### Phase 2 — Consolidate and clarify ownership

- Choose one source of truth for business/receipt settings.
- Remove or route the orphaned Branding controller/service.
- Remove Users/Permissions from Settings navigation; point to Business Group People.
- Remove or replace stale About System content.
- Stop using the local `resources/js/data/settings.ts` store as a settings source of truth.
- Decide whether the global `settings` prop should be hidden from Company pages.

### Phase 3 — Company Settings foundation

- Add a company-scoped settings store/service and company settings permission.
- Keep `/company/settings` under `company.required`.
- Add isolation tests: Company A cannot read or update Company B settings.
- Keep platform `settings.access` separate.
- Do not add every category at once; start with Business profile and Localization.

### Phase 4 — Migrate operational settings incrementally

- Move Business/Receipt settings first because they have verified consumers.
- Migrate POS/Inventory/Sales/Purchases only when their module consumers are confirmed.
- Preserve global values as defaults or seed values during migration.
- Remove global operational groups only after all consumers move.

### Phase 5 — Account and future settings

- Add a real Account/Profile route and page; do not mix it with company settings.
- Add password/security UI using existing auth routes.
- Add module-specific settings only when a module has a concrete setting requirement.
- Review platform defaults and module integration after company settings are stable.

---

## 11. Files and Components Inspected

Routes and controllers:

- `routes/web.php`
- `routes/auth.php`
- `app/Http/Controllers/SettingsController.php`
- `app/Http/Controllers/BrandingController.php`
- `app/Http/Controllers/BackupController.php`
- `app/Http/Controllers/UserAdministrationController.php`
- `app/Http/Controllers/OrganizationController.php`
- `app/Http/Controllers/SaleController.php`
- `app/Http/Controllers/PurchaseController.php`
- `app/Http/Controllers/PaymentController.php`
- `app/Http/Controllers/ReportShareController.php`
- `app/Http/Controllers/ReportController.php`

Settings domain and persistence:

- `app/Domains/Settings/Services/SettingService.php`
- `app/Domains/Settings/DTOs/UpdateSettingsData.php`
- `app/Http/Requests/Settings/UpdateSettingsRequest.php`
- `app/Models/Setting.php`
- `database/migrations/2026_07_25_204222_create_settings_table.php`
- `database/seeders/DatabaseSeeder.php`
- `app/Domains/Branding/Services/BrandingService.php`
- `app/Domains/Organization/Services/OrganizationSettingService.php`
- `app/Models/Organization.php`
- `app/Http/Middleware/HandleInertiaRequests.php`

Frontend:

- `resources/js/Pages/settings/Index.tsx`
- `resources/js/Pages/settings/Business.tsx`
- `resources/js/Pages/settings/POS.tsx`
- `resources/js/Pages/settings/Inventory.tsx`
- `resources/js/Pages/settings/Sales.tsx`
- `resources/js/Pages/settings/Purchases.tsx`
- `resources/js/Pages/settings/Receipt.tsx`
- `resources/js/Pages/settings/BackupRestore.tsx`
- `resources/js/Pages/settings/AboutSystem.tsx`
- `resources/js/Pages/settings/UsersUnavailable.tsx`
- `resources/js/Pages/components/SettingsComponents.tsx`
- `resources/js/Pages/Company/Settings.tsx`
- `resources/js/Pages/Organization/Overview.tsx`
- `resources/js/data/settings.ts`
- `resources/js/lib/format.ts`
- `resources/js/features/reporting/hooks/useBusinessSettings.ts`
- `resources/js/domain/transactions/strategies/sale.ts`
- `resources/js/domain/transactions/strategies/purchase.ts`
- `resources/js/layouts/Sidebar.tsx`
- `resources/js/layouts/PlatformLayout.tsx`
- `resources/js/features/navigation/UserMenu.tsx`
- `resources/js/app.tsx`

Tests:

- `tests/Feature/Settings/SettingsTest.php`
- `tests/Feature/Settings/UserAdministrationTest.php`
- `tests/Feature/Company/CompanySettingsTest.php`
- `tests/Feature/Backup/BackupHttpTest.php`
- `tests/Feature/Branding/BrandingTest.php`
- `tests/Feature/ProfileTest.php`
- `tests/Feature/Auth/PasswordUpdateTest.php`

Previous state:

- `git show 7ad87e9:routes/web.php`
- `git show 7ad87e9:resources/js/layouts/Sidebar.tsx`
- `git show 7ad87e9:app/Http/Controllers/SettingsController.php`
- `git show 7ad87e9:resources/js/Pages/settings/Index.tsx`
- `git show 7ad87e9:resources/js/Pages/settings/UsersList.tsx`

---

## 12. Confirmation

This audit did not modify application code, database schema, migrations, routes, permissions, frontend components, or runtime data.

The only file created is this report:

`docs/architecture/settings-architecture-audit.md`

Implementation should wait for review and approval of the ownership and roadmap decisions above.
