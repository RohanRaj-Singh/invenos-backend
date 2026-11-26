# Invenos Authorization Matrix

**Status:** Implemented — authorization remediation and M4 operational isolation  
**Source of truth:** `routes/web.php`, `routes/auth.php`, middleware, controllers, and `AuthorizationService`  
**Related:** `docs/architecture/m3-authorization-foundation.md`, `docs/architecture/authorization-audit.md`

Legend:

- **Context:** `auth` = authenticated only; `company` = `company.required`; `org` = `organization.required`; `platform` = platform gate.
- **Permission:** canonical permission enforced by middleware or controller.
- **Record scope:** the tenant boundary enforced for the resource, including company/organization scopes, route-model binding guards, and explicit ownership checks.

> Current state: operational records are company-scoped, organization-owned records are organization-scoped, and cross-company/cross-organization reads and mutations have regression coverage. Sales/purchase lifecycle delete/archive remains platform-only; product catalog mutations are governed by the organization role through `catalog.manage`. Company delete permissions remain prerequisites, not standalone authority.

---

## 1. Authentication and Account Routes

| Method | URI | Action | Context | Permission | Scope |
| --- | --- | --- | --- | --- | --- |
| GET | `/register` | Disabled closure | guest | Public registration disabled (403) | — |
| POST | `/register` | Disabled closure | guest | Public registration disabled (403) | — |
| GET | `/login` | `AuthenticatedSessionController@create` | guest | — | — |
| POST | `/login` | `AuthenticatedSessionController@store` | guest | `active=1` login gate | — |
| GET | `/forgot-password` | `PasswordResetLinkController@create` | guest | — | — |
| POST | `/forgot-password` | `PasswordResetLinkController@store` | guest | — | — |
| GET | `/reset-password/{token}` | `NewPasswordController@create` | guest | — | — |
| POST | `/reset-password` | `NewPasswordController@store` | guest | — | — |
| GET | `/confirm-password` | `ConfirmablePasswordController@show` | auth | — | — |
| POST | `/confirm-password` | `ConfirmablePasswordController@store` | auth | — | — |
| PUT | `/password` | `PasswordController@update` | auth | current password required | — |
| POST | `/logout` | `AuthenticatedSessionController@destroy` | auth | — | — |
| GET | `/invitations/{token}` | `InvitationAcceptanceController@show` | public | valid invitation token | invitation-scoped |
| POST | `/invitations/{token}` | `InvitationAcceptanceController@store` | public | valid invitation token + email match | invitation-scoped |

Removed from the current onboarding path:

- Email verification routes (`/verify-email`, `/verify-email/{id}/{hash}`, `/email/verification-notification`) because `User` does not implement `MustVerifyEmail` and onboarding is invitation-only.
- Public registration controller routing.

---

## 2. Context and Organization Routes

| Method | URI | Action | Context | Permission | Record scope |
| --- | --- | --- | --- | --- | --- |
| GET | `/no-company` | Inertia `Company/NoCompany` | auth | — | — |
| POST | `/company/switch` | `CompanySwitchController@store` | auth | accessible company + organization membership | — |
| GET | `/organization/select` | `OrganizationSwitchController@select` | auth | administrable organization | — |
| POST | `/organization/switch` | `OrganizationSwitchController@store` | auth | administrable organization | — |
| GET | `/settings/companies` | Redirect | auth | redirects to organization companies | — |
| GET | `/organization` | `OrganizationController@index` | org | `organization.admin` + `organization.view` | organization-scoped |
| PUT | `/organization` | `OrganizationController@update` | org | `organization.admin` + `organization.update` | organization-scoped |
| GET | `/organization/audit` | `OrganizationAuditController@index` | org | `organization.admin` + `organization.audit.view` | `audit_logs.organization_id` = active organization |
| GET | `/organization/members` | `OrganizationMemberController@index` | org | `organization.admin` + `organization.members.view` | organization-scoped |
| PUT | `/organization/members/{user}` | `OrganizationMemberController@update` | org | `organization.admin` + `organization.members.manage` | target must be an organization member; owner/admin guards |
| POST | `/organization/owner` | `OrganizationMemberController@transferOwner` | org | `organization.admin` + `organization.ownership.transfer` | owner only; target must be an active organization member |
| GET | `/organization/invitations` | `OrganizationInvitationController@index` | org | `organization.admin` + `organization.members.view` | organization-scoped |
| POST | `/organization/invitations` | `OrganizationInvitationController@store` | org | `organization.admin` + `organization.members.invite` | email/company validated against active organization |
| POST | `/organization/invitations/{invitation}/revoke` | `OrganizationInvitationController@revoke` | org | `organization.admin` + `organization.members.manage` | invitation must belong to active organization |
| GET | `/organization/companies` | `CompanyManagementController@index` | org | `organization.admin` + `organization.companies.view` | organization-scoped |
| POST | `/organization/companies` | `CompanyManagementController@store` | org | `organization.admin` + `organization.companies.create` | creates in active organization |
| PUT | `/organization/companies/{company}` | `CompanyManagementController@update` | org | `organization.admin` + `organization.companies.update` | company must belong to active organization |
| POST | `/organization/companies/{company}/members` | `CompanyManagementController@syncMembers` | org | `organization.admin` + `organization.companies.members.manage` | company must belong to active organization; users must be active organization members |

Organization members have no organization administration permissions and remain blocked by the outer `organization.admin` gate.

---

## 3. Platform Administration

| Method | URI | Action | Context | Permission | Record scope |
| --- | --- | --- | --- | --- | --- |
| GET | `/platform/organizations` | `PlatformOrganizationController@index` | platform | `platform.organizations.provision` | platform-wide |
| POST | `/platform/organizations` | `PlatformOrganizationController@store` | platform | `platform.organizations.provision` | creates organization; creator becomes org admin |

---

## 4. Dashboard and Metrics

| Method | URI | Action | Context | Permission | Record scope |
| --- | --- | --- | --- | --- | --- |
| GET | `/` | `DashboardController@index` | company | `dashboard.view` | company-scoped |
| GET | `/api/dashboard/metrics` | `DashboardController@metrics` | company | `dashboard.view` | company-scoped |
| GET | `/company/settings` | `CompanySettingsController@edit` | company | `settings.view` | company-scoped settings |
| PUT | `/company/settings` | `CompanySettingsController@update` | company | `settings.manage` | writes only the active company's settings |
| GET | `/workspace` | Inertia `Workspace/Index` | auth | — | organization memberships and accessible companies only |
| GET | `/workspace/catalog/products` | `OrganizationCatalogController@index` | org | `organization.catalog.manage` | active organization product catalog |
| GET | `/workspace/catalog/products/create` | `OrganizationCatalogController@create` | org | `organization.catalog.manage` | active organization |
| POST | `/workspace/catalog/products` | `OrganizationCatalogController@store` | org | `organization.catalog.manage` | creates product in active organization; no stock initialization |
| GET | `/workspace/catalog/products/generate-sku` | `OrganizationCatalogController@generateSku` | org | `organization.catalog.manage` | active organization |
| GET | `/workspace/catalog/products/{id}` | `OrganizationCatalogController@show` | org | `organization.catalog.manage` | product must belong to active organization |
| GET | `/workspace/catalog/products/{id}/edit` | `OrganizationCatalogController@edit` | org | `organization.catalog.manage` | product must belong to active organization |
| PUT | `/workspace/catalog/products/{id}` | `OrganizationCatalogController@update` | org | `organization.catalog.manage` | product must belong to active organization; stock fields ignored |
| POST | `/workspace/catalog/products/{id}/archive` | `OrganizationCatalogController@archive` | org | `organization.catalog.manage` | product must belong to active organization |
| POST | `/workspace/catalog/products/{id}/unarchive` | `OrganizationCatalogController@unarchive` | org | `organization.catalog.manage` | product must belong to active organization |
| DELETE | `/workspace/catalog/products/{id}` | `OrganizationCatalogController@destroy` | org | `organization.catalog.manage` | product must belong to active organization; existing lifecycle blockers apply |
| GET | `/no-company` | Inertia `Company/NoCompany` | auth | — | — |

Platform/global settings remain at `/settings/*` behind `auth + settings.access` and are separate from the company-scoped Settings placeholder.

---

## 4. Inventory and Products

| Method | URI | Action | Context | Permission | Record scope |
| --- | --- | --- | --- | --- | --- |
| GET | `/inventory` | `InventoryController@index` | company | `inventory.view` | — |
| GET | `/inventory/movements` | `InventoryController@movements` | company | `inventory.view` | — |
| GET | `/inventory/low-stock` | `InventoryController@lowStock` | company | `inventory.view` | — |
| GET | `/inventory/valuation` | `InventoryController@valuation` | company | `inventory.view` | — |
| POST | `/inventory/adjust` | `InventoryController@adjust` | company | `inventory.adjust_stock` | M4 |
| GET | `/inventory/add` | `ProductController@create` | company | `catalog.manage` (`organization.catalog.manage`) | Organization-owned catalog |
| POST | `/inventory` | `ProductController@store` | company | `catalog.manage` (`organization.catalog.manage`) | Organization-owned catalog |
| GET | `/inventory/product/{id}` | `ProductController@show` | company | `products.view` | M4 |
| GET | `/inventory/product/{id}/edit` | `ProductController@edit` | company | `catalog.manage` (`organization.catalog.manage`) | Organization-owned catalog |
| PUT | `/inventory/product/{id}` | `ProductController@update` | company | `catalog.manage` (`organization.catalog.manage`) | Organization-owned catalog |
| DELETE | `/inventory/product/{id}` | `ProductController@destroy` | company | `catalog.manage` + product lifecycle safety | Organization-owned catalog |
| POST | `/inventory/product/{id}/archive` | `ProductController@archive` | company | `catalog.manage` (`organization.catalog.manage`) | Organization-owned catalog |
| POST | `/inventory/product/{id}/unarchive` | `ProductController@unarchive` | company | `catalog.manage` (`organization.catalog.manage`) | Organization-owned catalog |
| GET | `/inventory/generate-sku` | `ProductController@generateSku` | company | `catalog.manage` (`organization.catalog.manage`) | Organization-owned catalog |

---

## 5. Purchases

| Method | URI | Action | Context | Permission | Record scope |
| --- | --- | --- | --- | --- | --- |
| GET | `/purchases` | `PurchaseController@index` | company | `purchases.view` | — |
| GET | `/purchases/new` | `PurchaseController@create` | company | `purchases.create` | — |
| POST | `/purchases` | `PurchaseController@store` | company | `purchases.create` | — |
| GET | `/purchases/returns` | `PurchaseReturnController@index` | company | `returns.view` | — |
| GET | `/purchases/returns/{id}` | `PurchaseReturnController@show` | company | `returns.view` | M4 |
| GET | `/purchases/{id}/print` | `PurchaseController@printBill` | company | `purchases.print` | M4 |
| GET | `/purchases/{id}` | `PurchaseController@show` | company | `purchases.view` | M4 |
| DELETE | `/purchases/{id}` | `PurchaseController@destroy` | company | `purchases.delete` + `lifecycle.delete-purchases` | M4 |

---

## 6. Sales

| Method | URI | Action | Context | Permission | Record scope |
| --- | --- | --- | --- | --- | --- |
| GET | `/sales` | `SaleController@index` | company | `sales.view` | — |
| POST | `/sales` | `SaleController@store` | company | `sales.create` | — |
| GET | `/sales/pos` | `SaleController@create` | company | `sales.create` | — |
| GET | `/sales/returns` | `SaleReturnController@index` | company | `returns.view` | — |
| GET | `/sales/returns/{id}` | `SaleReturnController@show` | company | `returns.view` | M4 |
| GET | `/sales/{id}/print` | `SaleController@printInvoice` | company | `sales.print_invoice` | M4 |
| GET | `/sales/{id}/pdf` | `DocumentPdfController@invoice` | company | `sales.print_invoice` | M4 |
| GET | `/sales/{id}` | `SaleController@show` | company | `sales.view` | M4 |
| DELETE | `/sales/{id}` | `SaleController@destroy` | company | `sales.delete` + `lifecycle.delete-sales` | M4 |

---

## 7. Expenses

| Method | URI | Action | Context | Permission | Record scope |
| --- | --- | --- | --- | --- | --- |
| GET | `/expenses` | `ExpenseController@index` | company | `expenses.view` | — |
| GET | `/expenses/new` | `ExpenseController@create` | company | `expenses.create` | — |
| POST | `/expenses` | `ExpenseController@store` | company | `expenses.create` | — |
| GET | `/expenses/categories` | `ExpenseController@listCategories` | company | `expenses.view` | — |
| GET | `/expenses/{id}` | `ExpenseController@show` | company | `expenses.view` | M4 |

---

## 8. Contacts

| Method | URI | Action | Context | Permission | Record scope |
| --- | --- | --- | --- | --- | --- |
| GET | `/contacts` | `ContactController@index` | company | `contacts.view` | — |
| GET | `/contacts/create` | `ContactController@create` | company | `contacts.create` | — |
| GET | `/contacts/add` | Redirect to create | company | `contacts.create` | — |
| POST | `/contacts` | `ContactController@store` | company | `contacts.create` | — |
| GET | `/contacts/{id}` | `ContactController@show` | company | `contacts.view` | M4 |
| PUT | `/contacts/{id}` | `ContactController@update` | company | `contacts.edit` | M4 |
| DELETE | `/contacts/{id}` | `ContactController@destroy` | company | `contacts.delete` | M4 |

Removed broken routes with no controller methods:

- `GET /contacts/{id}/edit`
- `POST /contacts/{id}/ledger`

---

## 9. Payments

| Method | URI | Action | Context | Permission | Record scope |
| --- | --- | --- | --- | --- | --- |
| GET | `/payments` | `PaymentController@index` | company | `payments.view` | — |
| POST | `/payments` | `PaymentController@store` | company | `payments.create` | — |
| POST | `/payments/customer` | `PaymentController@storeCustomerPayment` | company | `payments.create` | M4 |
| POST | `/payments/supplier` | `PaymentController@storeSupplierPayment` | company | `payments.create` | M4 |
| DELETE | `/payments/{id}` | `PaymentController@destroy` | company | `payments.delete` + `lifecycle.permanent-delete` | M4 |
| GET | `/payments/print/receipt/{id}` | `PaymentController@printPayment` | company | `payments.view` | M4 |

The route previously pointed at missing `PaymentController@printReceipt`; it now uses the existing `printPayment` method.

---

## 10. Returns

| Method | URI | Action | Context | Permission | Record scope |
| --- | --- | --- | --- | --- | --- |
| GET | `/returns/sale` | ReturnPage closure | company | `returns.manage` | — |
| GET | `/returns/purchase` | ReturnPage closure | company | `returns.manage` | — |
| POST | `/returns/sale` | `ReturnWorkflowController@storeSale` | company | `returns.manage` | M4 |
| POST | `/returns/purchase` | `ReturnWorkflowController@storePurchase` | company | `returns.manage` | M4 |
| GET | `/returns/{id}` | `ReturnWorkflowController@show` | company | `returns.view` | M4 |
| POST | `/returns/{id}/complete` | `ReturnWorkflowController@complete` | company | `returns.manage` | M4 |
| POST | `/returns/{id}/cancel` | `ReturnWorkflowController@cancel` | company | `returns.manage` | M4 |
| POST | `/returns/{id}/reverse` | `ReturnWorkflowController@reverse` | company | `returns.manage` | M4 |

---

## 11. Clinic

| Method | URI | Action | Context | Permission | Record scope |
| --- | --- | --- | --- | --- | --- |
| GET | `/clinic` | `ClinicController@index` | company | `clinic.view` | — |
| GET | `/clinic/patient/{id}` | `ClinicController@show` | company | `clinic.view` | M4 |
| GET | `/clinic/patient/{id}/visit` | `ClinicController@createVisit` | company | `clinic.manage` | M4 |
| POST | `/clinic/visits` | `ClinicController@storeVisit` | company | `clinic.manage` | M4 |
| GET | `/clinic/visit/{id}` | `ClinicController@showVisit` | company | `clinic.view` | M4 |
| DELETE | `/clinic/consultations/{id}` | `ClinicController@destroyConsultation` | company | `clinic.manage` + `lifecycle.delete-sales` | M4 |
| POST | `/clinic/consultations/{id}/restore` | `ClinicController@restoreConsultation` | company | `clinic.manage` + `lifecycle.restore-recycle-bin` | M4 |
| DELETE | `/clinic/prescriptions/{id}` | `ClinicController@destroyPrescription` | company | `clinic.manage` + `lifecycle.delete-sales` | M4 |
| POST | `/clinic/prescriptions/{id}/restore` | `ClinicController@restorePrescription` | company | `clinic.manage` + `lifecycle.restore-recycle-bin` | M4 |

---

## 12. Prescription Images

| Method | URI | Action | Context | Permission | Record scope |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/prescriptions/{prescription}/images` | `PrescriptionImageController@store` | company | `clinic.manage` | M4 |
| GET | `/api/prescriptions/{prescription}/images` | `PrescriptionImageController@index` | company | `clinic.view` | M4 |
| DELETE | `/api/prescription-images/{id}` | `PrescriptionImageController@destroy` | company | `clinic.manage` | M4 |
| GET | `/api/prescription-images/{id}/download` | `PrescriptionImageController@download` | company | `clinic.view` | M4 |

The controllers still resolve records directly by ID. They do not yet verify that the prescription/image belongs to the active company because no operational company ownership column exists. This residual IDOR is explicitly deferred to M4.

---

## 13. Reports

All report routes require `reports.view` unless a more specific permission is listed.

| Method | URI | Action | Context | Permission |
| --- | --- | --- | --- | --- |
| GET | `/reports` | `ReportController@index` | company | `reports.view` |
| GET | `/reports/sales` | `ReportController@salesRegister` | company | `reports.view` |
| GET | `/reports/sales/by-customer` | `ReportController@salesByCustomer` | company | `reports.view` |
| GET | `/reports/sales/top-products` | `ReportController@topProducts` | company | `reports.view` |
| GET | `/reports/purchases` | `ReportController@purchaseRegister` | company | `reports.view` |
| GET | `/reports/stock` | `ReportController@stockSummary` | company | `reports.view` |
| GET | `/reports/stock/print` | `ReportController@printStock` | company | `reports.print` |
| GET | `/reports/stock/ledger` | `ReportController@stockLedger` | company | `reports.view` |
| GET | `/reports/stock/low-stock` | `ReportController@lowStock` | company | `reports.view` |
| GET | `/reports/customers/ledger` | `ReportController@customerLedger` | company | `reports.view` |
| GET | `/reports/suppliers/ledger` | `ReportController@supplierLedger` | company | `reports.view` |
| GET | `/reports/day-book` | `ReportController@dayBook` | company | `reports.view` |
| GET | `/reports/financial-overview` | `ReportController@financialOverview` | company | `reports.view` |
| GET | `/reports/product-ledger` | `ReportController@productTimeline` | company | `reports.view` |
| GET | `/reports/cash-flow` | `ReportController@cashFlow` | company | `reports.view` |
| GET | `/reports/pnl` | `ReportController@profit` | company | `reports.view` |
| GET | `/reports/balance-sheet` | `ReportController@balanceSheet` | company | `reports.view` |
| GET | `/reports/party` | `ReportController@party` | company | `reports.view` |
| GET | `/reports/sales/export/csv` | `ReportController@exportSalesCsv` | company | `reports.export` |
| GET | `/reports/purchases/export/csv` | `ReportController@exportPurchasesCsv` | company | `reports.export` |
| GET | `/reports/stock/export/csv` | `ReportController@exportStockCsv` | company | `reports.export` |
| GET | `/reports/stock/export/excel` | `ReportController@exportStockExcel` | company | `reports.export` |
| GET | `/reports/stock/ledger/export/csv` | `ReportController@exportStockLedgerCsv` | company | `reports.export` |
| GET | `/reports/stock/low-stock/export/csv` | `ReportController@exportLowStockCsv` | company | `reports.export` |
| GET | `/reports/day-book/export/csv` | `ReportController@exportDayBookCsv` | company | `reports.export` |
| GET | `/reports/share/{report}` | `ReportShareController@share` | company | `reports.export` |
| GET | `/reports/share/download/{path}` | `ReportShareController@download` | company | `reports.export` |

`ReportShareController@download` was previously missing. It now validates a `share_*.pdf` basename in the system temp directory and streams it as an attachment.

---

## 14. Settings

All settings routes require auth + company context + platform `settings.access`.

| Method | URI | Action | Permission |
| --- | --- | --- | --- |
| GET | `/settings` | `SettingsController@index` | `settings.access` |
| PUT | `/settings` | `SettingsController@update` | `settings.access` |
| GET | `/settings/business` | `SettingsController@edit` | `settings.access` |
| PUT | `/settings/business` | `SettingsController@update` | `settings.access` |
| GET | `/settings/pos` | Inertia POS settings | `settings.access` |
| GET | `/settings/inventory` | Inertia Inventory settings | `settings.access` |
| GET | `/settings/sales` | Inertia Sales settings | `settings.access` |
| GET | `/settings/purchases` | Inertia Purchases settings | `settings.access` |
| GET | `/settings/receipt` | Inertia Receipt settings | `settings.access` |
| GET | `/settings/users` | `UserAdministrationController@index` | `settings.access` |
| POST | `/settings/users` | `UserAdministrationController@unavailable` | `settings.access`, returns 501 |
| PUT | `/settings/users/{id}` | `UserAdministrationController@unavailable` | `settings.access`, returns 501 |
| GET | `/settings/permissions` | `UserAdministrationController@permissions` | `settings.access` |
| POST | `/settings/permissions/user/{id}` | `UserAdministrationController@unavailable` | `settings.access`, returns 501 |
| GET | `/settings/backup` | `BackupController@index` | `settings.access` |
| POST | `/settings/backup` | `BackupController@store` | `settings.access` |
| POST | `/settings/backup/inspect` | `BackupController@inspectUpload` | `settings.access` |
| POST | `/settings/backup/restore/{restoreRun}` | `BackupController@restore` | `settings.access` |
| GET | `/settings/backup/{backup}/download` | `BackupController@download` | `settings.access` |
| POST | `/settings/backup/{backup}/verify` | `BackupController@verify` | `settings.access` |
| POST | `/settings/backup/{backup}/inspect` | `BackupController@inspectBackup` | `settings.access` |
| DELETE | `/settings/backup/{backup}` | `BackupController@destroy` | `settings.access` |
| GET | `/settings/about` | Inertia About | `settings.access` |

User admin mutation routes are intentionally disabled with a clear 501 until the server-backed membership/invitation milestones.

---

## 15. Utilities

All utilities routes require auth + platform `utilities.access`. They are outside `company.required` so platform administrators and utilities users can operate without an active company.

| Method | URI | Action | Permission |
| --- | --- | --- | --- |
| GET | `/utilities/recycle-bin` | `RecycleBinController@index` | `utilities.access` + lifecycle view gate |
| POST | `/utilities/recycle-bin/{type}/{id}/restore` | `RecycleBinController@restore` | `utilities.access` + lifecycle restore gate |
| DELETE | `/utilities/recycle-bin/{type}/{id}` | `RecycleBinController@permanentDelete` | `utilities.access` + lifecycle permanent-delete gate |
| GET | `/utilities/audit-log` | `AuditLogController@index` | `utilities.access` |
| GET | `/utilities/system-health` | `SystemHealthController@index` | `utilities.access` |

---

## 16. Removed or Disabled Routes

| Route | Reason | M3-0 outcome |
| --- | --- | --- |
| `GET /contacts/{id}/edit` | Controller method missing; no page existed | Removed |
| `POST /contacts/{id}/ledger` | Controller method missing | Removed |
| `GET /settings/users` | Controller methods missing and UI was mock-only | Replaced with placeholder |
| `POST /settings/users` | No server-backed creation workflow yet | 501 |
| `PUT /settings/users/{id}` | No server-backed update workflow yet | 501 |
| `GET /settings/permissions` | Mock permission UI | Replaced with placeholder |
| `POST /settings/permissions/user/{id}` | Mock permission update | 501 |
| `GET/POST /register` | Uncontrolled public registration and broken username/page | 403 invite-only response |
| Email verification routes | `MustVerifyEmail` not implemented and onboarding is invite-only | Removed |

---

## 17. Remaining Authorization Gaps

1. **Custom roles:** organization and company roles remain fixed. No custom role editor is implemented.
2. **Company member lifecycle UI:** company access can be assigned/removed, but company membership status (suspended/revoked) is not modeled separately from organization membership status.
3. **Legacy settings user routes:** `/settings/users` and `/settings/permissions` explain that user administration moved to Organization > Members/Invitations; mutation routes remain 501.
4. **Organization ownership recovery:** owner transfer and last-owner guards are implemented; platform recovery remains future work.
5. **Company admin member management:** company-scoped `company.members.manage` is not routed; organization admins manage company access.
6. **Fail-closed scope bypass:** `CompanyScope` intentionally allows global access for workspace, organization, platform, settings, utilities, auth, console, and tests. New platform areas must either use a bypassed route prefix or explicitly opt out of company scoping.

---

## 18. Permission Catalog Decisions

- Organization permissions are enforced per route through `organization.permission`, with `organization.admin` retained as the outer gate. Shared product catalog mutations use the `catalog.manage` gate backed by `organization.catalog.manage`; the Workspace catalog routes use the same organization permission without `company.required`.
- Product catalog read access remains company-scoped through `products.view` inside Company ERP; Workspace catalog management is organization-scoped and does not require company membership.
- Organization members have no organization administration permissions; they retain company access only through company membership.
- Platform administration, organization administration, and company operations remain separate permission domains. Platform administrator status does not bypass product catalog governance.
- Lifecycle delete/archive for sales and purchases remains platform-only. Product catalog archive/delete is governed by the organization catalog permission. Company delete permissions remain route prerequisites for lifecycle actions, not standalone authority.
- Removed confirmed-dead permissions: `customers.*`, `suppliers.*`, `purchases.edit`, `sales.edit`, `sales.apply_discount`, `sales.override_price`, `sales.process_return`, `expenses.edit`, `expenses.delete`, `organization.settings.*`, `organization.roles.manage`, `organization.companies.deactivate`.
- Return creation now uses `returns.manage`; report print/export/share uses `reports.print` and `reports.export`; dashboard uses `dashboard.view`.
- Company settings use `settings.view` and `settings.manage`. Platform `settings.access` remains separate and is never granted through company roles.
