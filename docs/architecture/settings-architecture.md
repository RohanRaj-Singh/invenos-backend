# Invenos Settings Architecture

**Status:** Implemented
**Scope:** company Settings Centre, commission configuration, platform System hub
**Storage:** existing `company_settings.values` and global `settings.values` JSON; no new tables, no migrations.

---

## 1. Previous vs current architecture

### Before

- `/company/settings` was one long form containing business details, regional preferences, receipts, POS defaults, stock and numbering.
- The same page also contained a small card grid linking to Employees, Commission Rules, Commission Settings and Commission History.
- Commission configuration had a second entry point through Utilities → Commissions tabs (Rules/Settings).
- `/settings` (installation) was reachable only by URL; business/receipt legacy pages duplicated company configuration.
- Several form controls (website, description, date/time format, receipt visibility toggles) had no request validation rules and were silently discarded on save.

### Now

- `/company/settings` is a **category landing page** (Settings Centre).
- Each category has a focused page with its own form sections, save/cancel, validation and breadcrumbs.
- All company writes still go through `PUT /company/settings` and `CompanySettingService`; no duplicate storage.
- Commission **configuration** lives under Settings → Commissions; commission **operations** remain in Utilities → Commissions.
- Platform settings are a separate System hub at `/settings`, with legacy duplicate pages redirected.

---

## 2. Company categories

| Category | Route | Settings groups | Permission |
| --- | --- | --- | --- |
| General | `/company/settings/general` | `business` | `settings.view` |
| Sales & POS | `/company/settings/sales` | `pos`, `receipt`, `sales` | `settings.view` |
| Purchases | `/company/settings/purchases` | `purchases` | `settings.view` |
| Inventory | `/company/settings/inventory` | `inventory`, `accounting`, `production` | `settings.view` |
| Employees & Access | `/company/settings/employees` → `/company/employees` | employee management + capabilities | `employees.manage` |
| Commissions | `/company/settings/commissions` | `commission` + link to commission rules | `commissions.manage` |

The landing page itself is available when the user has any of `settings.view`, `employees.manage` or `commissions.manage`; cards are filtered to the categories the user can actually open.

### Implemented controls

- **General:** business name, phone, email, website, address, description, currency, currency symbol, timezone, date format, time format.
- **Sales & POS:** default payment method, hold sales, sale/purchase receipt titles, paper size, header/footer/terms, receipt party visibility, sale number prefix.
- **Purchases:** purchase number prefix.
- **Inventory:** allow negative stock; non-restocking return COGS policy; positive-adjustment valuation; automatic production purchase-price update.
- **Employees & Access:** existing invite/role/suspend/remove, password set, capabilities.
- **Commissions:** enable commission, require approval, commission rules link, commission workspace link.

### Deliberately not created

- **Integrations** and **Notifications** — no backend configuration exists. Creating cards or controls would be fake UI.
- **Company Security & Data** — backup/restore is installation-wide and remains platform-only. No company-level security settings exist.
- **Settings search** — with six categories the landing cards and persistent category navigation are sufficient; adding a search index would be unused complexity.

---

## 3. Platform settings

`/settings` is the **System hub**, available only through `settings.access` (platform administrators).

| Area | Route | Purpose |
| --- | --- | --- |
| System overview | `/settings` | Cards for administration and maintenance |
| Businesses | `/platform/organizations` | Provision organizations |
| Companies | `/platform/companies` | Global company directory |
| Users | `/platform/users` | Global user directory |
| Super admins | `/platform/admins` | Platform administrator management |
| Audit log | `/utilities/audit-log` | Installation-wide audit trail |
| System health | `/utilities/system-health` | Runtime status |
| Backup & restore | `/settings/backup` | Installation backups |
| About | `/settings/about` | Version and stack information |

Platform pages render in `WorkspaceLayout` and the persistent **System** nav entry is highlighted for `/platform`, `/settings` and `/utilities` routes.

Company and platform settings never share a destination:

- company operational configuration is only under `/company/settings*`;
- installation configuration is only under `/settings*`, `/platform*`, `/utilities*`;
- the platform System hub does not contain company profile, currency, receipts or POS preferences.

---

## 4. Persistence ownership

### Company

- `CompanySettingService` merges defaults from `SettingService::defaults()` (minus `backup`) with the company’s saved values.
- `CompanySettingService::update()` merges only known groups via `array_replace`, then writes the JSON `values` column on `company_settings`.
- Every company route uses the active company from `CompanyContext`; `CompanySetting::forCompany` keeps records isolated.
- No database migrations were added.

### Platform

- `SettingService` owns the global `settings.values` JSON and cache key `app_settings`.
- Global settings remain fallbacks for a few non-company concerns (backup naming, report timezone fallback, negative-stock default when a company has no value).
- Company operations read `CompanySettingService`, not the global store.

### Validation

`UpdateSettingsRequest` is the single validator for company updates. It now includes the previously dropped fields:

- `business.website`, `business.description`, `business.date_format`, `business.time_format`
- `receipt.show_business_name`, `receipt.show_phone`, `receipt.show_business_address`

Category forms submit the complete loaded settings object, so saving one category does not erase other groups.

### Accounting and production

- `accounting.non_restocking_return_cogs` (`retain` default, `reverse`) controls non-restocking/damaged return COGS. The value is snapshotted on `returns.non_restock_cogs_treatment` at completion so later setting changes cannot rewrite historical reports.
- `accounting.positive_adjustment_valuation` (`average` default, `enter_cost`, `uncosted`) controls how positive stock adjustments affect valuation. It affects new adjustments only; the resulting average and movement are persisted at completion.
- `production.update_purchase_price_from_cost` (false default) controls whether successful production updates the product's purchase price.
- Saleable return COGS is fixed to original sale-item cost and is not configurable.
- The return accounting-date policy and cash-basis profit view remain deferred.

### Commission

- The `commission` group (`enabled`, `approval_required`) is stored in the same company settings record.
- `PUT /company/commission-settings` remains the write endpoint; `/company/commission-settings` (GET) redirects to the Settings → Commissions category.
- Commission rules remain their own table via the existing `CommissionRuleController`; no commission storage was duplicated.

---

## 5. Authorization

| Capability | Enforcement |
| --- | --- |
| View Settings landing | controller guard: any of `settings.view`, `employees.manage`, `commissions.manage` |
| Open General/Sales/Purchases/Inventory | `company.permission:settings,view` |
| Save company settings | `company.permission:settings,manage` (save button also hidden without it) |
| Open Employees category | `company.permission:employees,manage`; redirects to employee management |
| Open Commissions category | `company.permission:commissions,manage` |
| Update commission behaviour | same `commissions.manage` gate on the existing endpoint |
| Commission rules | existing `commissions.manage` gate |
| Commission operations/payout | existing Utilities routes; payout still requires `commissions.payout` |
| Platform System hub | `can:settings.access` |
| Platform pages | `platform.admin` / `platform.organizations.provision` |
| Platform utilities | `utilities.access` |

Frontend visibility mirrors these capabilities, but the server remains authoritative.

---

## 6. Navigation architecture

```text
Company sidebar
├── operational modules …
├── Settings      → /company/settings
└── Utilities     → /company/utilities

Settings landing
├── General
├── Sales & POS
├── Purchases
├── Inventory
├── Employees & Access
└── Commissions

Category page
├── desktop: persistent category sidebar
├── mobile: horizontally scrollable category chips
└── breadcrumb: Settings → Category

Platform
Workspace nav → System → /settings
```

- The Settings sidebar entry is active for `/company/settings*`, `/company/commission-rules` and `/company/employees`.
- Employees remains a dedicated management screen but carries a Settings breadcrumb.
- Utilities keeps only operational tools: commission history/calculator/detail, My Commission, Recycle Bin, Audit Log, System Health (platform-only).
- Commission Rules is wrapped in the Settings category shell; its configuration no longer appears inside Utilities.

---

## 7. Routes

### Company (retained unless noted)

| Method | URI | Name | Notes |
| --- | --- | --- | --- |
| GET | `/company/settings` | `company.settings` | New category landing |
| GET | `/company/settings/general` | `company.settings.category` | `category=general` |
| GET | `/company/settings/sales` | `company.settings.category` | `category=sales` |
| GET | `/company/settings/purchases` | `company.settings.category` | `category=purchases` |
| GET | `/company/settings/inventory` | `company.settings.category` | `category=inventory` |
| GET | `/company/settings/employees` | `company.settings.employees` | Redirects to `/company/employees` |
| GET | `/company/settings/commissions` | `company.settings.commissions` | Commission configuration |
| PUT | `/company/settings` | `company.settings.update` | Unchanged endpoint |
| GET | `/company/commission-settings` | `company.commission-settings.edit` | Now redirects to Settings → Commissions |
| PUT | `/company/commission-settings` | `company.commission-settings.update` | Retained |
| GET/POST | `/company/commission-rules*` | `company.commission-rules.*` | Retained; rendered in Settings shell |
| GET/POST/PUT/DELETE | `/company/employees*` | `company.employees.*` | Retained; includes direct password set |

### Platform

| Method | URI | Status |
| --- | --- | --- |
| GET | `/settings` | System hub |
| GET | `/settings/backup` | Retained |
| GET | `/settings/about` | Retained |
| GET | `/settings/business` | Redirects to `/settings` (legacy duplicate) |
| GET | `/settings/receipt` | Redirects to `/settings` (legacy duplicate) |
| GET | `/settings/users` | Retained placeholder (`settings/UsersUnavailable`) |
| GET | `/settings/permissions` | Retained placeholder |
| POST | `/settings/users`, `/settings/permissions/*` | Retained 501 responses |

The Business/Receipt **pages** still exist on disk but are no longer routed. They can be deleted once no external bookmark depends on them.

### Employee passwords

- The previous email reset-link endpoint was removed.
- `POST /company/employees/{user}/password` sets the password directly.
- Validation: required string, **minimum 4 characters**, maximum 255.
- The UI is a single “Set password” dialog on the employee row; no email is sent.
- Self-service “Forgot password” under `/forgot-password` remains available for users.

---

## 8. Adding future settings

1. Add the storage group/default to `SettingService::defaults()` (and ensure `CompanySettingService` includes it).
2. Add validation rules to `UpdateSettingsRequest`.
3. Add the category or section to `resources/js/Pages/Company/Settings/categories.tsx`.
4. Create the page/section in `Company/Settings/Category.tsx`, or a dedicated page wrapped in `SettingsShell`.
5. Add the route under `/company/settings/...` with the correct `company.permission:*` middleware and include the category in the `whereIn` allow-list or as a specific route.
6. Add a feature test proving: load, save, reload persistence, validation failure, permission failure and company isolation.
7. Document the category in this file.

Only expose a control when a backend consumer exists. Do not add placeholder Integrations/Notifications pages until their configuration is implemented.

---

## 9. Verification

- Frontend production build passes (`npm run build`).
- Backend suite: **542 passed**, 9 pre-existing baseline failures (architecture directory, branding ×2, dashboard low-stock shape, DB sale cascade, Example route, ProfileTest deletion, reports inventory shape, insufficient-stock expectation).
- Added/updated tests:
  - category pages render (`general`, `sales`, `purchases`, `inventory`);
  - commission category requires `commissions.manage`;
  - employees category redirects;
  - legacy commission settings redirect;
  - previously dropped fields persist (website, description, date/time format, receipt toggle);
  - direct employee password set and 4-character minimum;
  - legacy platform business/receipt routes redirect;
  - existing company setting, operational setting, print and isolation tests still pass.

### Known limitations

- Integrations, Notifications and company Security & Data are intentionally absent until backend support exists.
- Settings search is not implemented; six categories plus chips/sidebar are sufficient.
- `settings/business` PUT and the unreferenced Business/Receipt page files remain for compatibility; they are not linked.
- Existing global setting fallbacks (timezone, backup naming, negative stock) remain in `SettingService`; company values take precedence.
- No new migrations or configuration storage were introduced.
