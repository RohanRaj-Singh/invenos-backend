# Invenos M4-0 — Operational Company Isolation Audit

**Status:** Read-only architecture audit (original baseline) — M4-A through M4-G now implemented  
**Scope:** Operational tables, queries, mutations, inventory, authorization, migration strategy, and M4 implementation planning  
**Original constraint:** No application code, schema, migration, route, configuration, database, frontend, or test changes were made during the audit.

---

## 1. Executive Summary

M1–M3 established a real organization/company access model:

- Organizations and companies.
- Organization/company memberships.
- Organization/company context and switching.
- Organization ownership, member administration, and invitations.
- Central scoped authorization.
- Organization and platform administration.

M4 must now make operational business data obey the active company. That isolation does **not** exist today.

Verified findings:

1. **No operational table has `company_id` or `organization_id`.** The only live `company_id` is on `company_user`; the only `organization_id` columns are on `companies`, `organization_user`, `invitations`, and `audit_logs`.
2. **`CompanyContext` is not consumed by operational services.** It is used by middleware, Inertia sharing, authorization, and company management only. Sales, purchases, payments, returns, inventory, expenses, contacts, clinic, and reports query globally.
3. **Every operational list, report, export, dashboard, and mutation is effectively installation-wide.**
4. **Record IDs are global.** `findOrFail($id)` paths for sales, purchases, contacts, returns, payments, prescriptions, and images have no company ownership check.
5. **Inventory is a single scalar per product.** `products.stock_quantity`, `products.uncosted_qty`, and average cost fields are product-wide, not company-wide. This is the highest-risk architectural conflict.
6. **Contacts have a single scalar balance.** `contacts.current_balance` is shared across whatever companies use the contact.
7. **Global unique indexes will collide once multiple companies share the database.** Examples: `sales.invoice_number`, `purchase_bills.invoice_ref`, `returns.return_number`, `expenses.expense_number`, and `financial_transactions.event_key`.
8. **The product catalog has no organization scope.** `products.category_id` points to a global category table, and there is no `products.organization_id`.
9. **Background commands and utilities are global.** Recycle bin, cash backfill, party reconciliation, stock reconciliation, and reset commands operate across all companies.
10. **Route-level permissions exist, but record-level ownership does not.** A user with a valid company role can still show/print/download another company's record by ID.

**Conclusion:** M4 cannot be implemented safely as a simple “add company_id to every table” migration. Inventory, contacts, shared catalog ownership, unique indexes, reports, and background processing require deliberate design. This document is the M4 specification baseline.

### M4-A implementation status (current)

M4-A is implemented:

- Operational ownership columns added and backfilled to the default organization/company.
- Shared catalog/reference tables have nullable `organization_id`.
- `company_product_stock` created and backfilled from product stock fields.
- Ownership relationships added to models.
- Global unique indexes remain in place.

M4-B is also implemented:

- `CompanyScope` and the `BelongsToCompany` / `BelongsToOrganization` model traits enforce read isolation when a company context exists.
- Core lists, detail/show routes, dashboards, reports, exports, clinic, and prescription-image reads are company/organization scoped.
- Raw report SQL has explicit company/organization predicates.

M4-C is also implemented:

- `CompanyGuard` validates cross-company references on sales, purchases, payments, returns, expenses, inventory, and products.
- Cross-company update/delete paths resolve as 404 through the existing scopes.
- Sales, purchases, expenses, returns and financial events use company-scoped unique indexes; categories and return reasons use organization-scoped indexes.
- Product SKU uniqueness remains application-scoped because one legacy duplicate exists in the dev database; the final index is deferred to M4-G.

M4-D is also implemented:

- Product detail sale/purchase history is company-scoped.
- Print, PDF, payment receipt, and return detail endpoints reject cross-company ids.
- Shared report artifacts are tagged with the active company and cannot be downloaded by another company.
- Recycle bin list/restore uses company-scoped records.
- Audit-log utility is organization-scoped; lifecycle and backup audit rows stamp organization ownership.

M4-E is also implemented:

- `company_product_stock` is the authoritative quantity/cost/status source.
- Product lists, detail pages, pickers, inventory views, reports, and financial inventory value overlay the active company's stock.
- Sale, purchase, inventory, product, and return write paths hydrate/mirror company stock.
- CostResolver scopes latest purchase fallback to the active company.
- `stock:reconcile` and reset-data handle company stock.

M4-F and M4-G are also implemented:

- Company switching clears company-scoped client state and remounts the in-memory application provider.
- Legacy product SKU duplicates were repaired and the organization-scoped unique index added.
- Legacy audit rows were backfilled to organizations where possible.
- Cash/party/stock commands accept company context; cash backfill requires a company for execution.
- `invenos:isolation-check` validates ownership, cross-company links, stock/product organization, uniques, and audit gaps.
- Tests: **335 passed / 13 failed**, with the same pre-existing failures.

See `docs/architecture/m4-a-operational-ownership.md`,
`docs/architecture/m4-b-company-read-isolation.md`,
`docs/architecture/m4-c-operational-write-isolation.md`,
`docs/architecture/m4-d-record-access-isolation.md`,
`docs/architecture/m4-e-company-stock-isolation.md`,
`docs/architecture/m4-f-frontend-company-context.md`, and
`docs/architecture/m4-g-final-cleanup-and-integrity.md`. M4 is complete.

---

## 2. Existing Architecture and Context Flow

### 2.1 Middleware order

From `bootstrap/app.php`:

```text
web
  ResolveOrganizationContext
  ResolveCompanyContext
  HandleInertiaRequests
  AddLinkHeadersForPreloadedAssets
```

Operational route group:

```text
auth
company.required
company.permission:<module>,<action>   (where applied)
```

Organization route group:

```text
auth
organization.required
organization.admin
```

Platform routes:

```text
auth
can:settings.access | can:utilities.access | can:platform.organizations.provision
```

### 2.2 Company context resolution

- `CompanyResolver::accessibleCompanies()` requires:
  - active company
  - active organization
  - company membership
  - active organization membership
- `ResolveCompanyContext`:
  - logs out inactive/soft-deleted users
  - clears an invalid session company
  - selects the session company or first accessible company
  - stores the company in `CompanyContext`
- `CompanyContext` exposes the active company, accessible companies, and company role.

### 2.3 Critical context gap

`CompanyContext` is **not passed into operational services**. Verified usage is limited to:

- `CompanyManagementController` for display/current-company checks.
- `AuthorizationService` for current-company checks.
- `HandleInertiaRequests` for shared props.
- Company/Organization middleware.

No sales, purchase, payment, return, inventory, expense, contact, clinic, report, export, or command service consumes the active company. This is the central M4 gap.

### 2.4 Route surface

Current route inventory:

```text
Total routes:              165
Authenticated routes:      159
Company-context routes:    127
Organization-gated routes: 13
Platform-gated routes:     25   (some overlap company context)
```

**127 company-context routes** were audited. Most have authentication and company permissions, but none verifies that the requested operational record belongs to the active company.

---

## 3. Operational Database Inventory

The live database has **44 base tables**:

- **23 operational/business-support tables** audited in detail.
- **21 platform/access/support tables** classified separately.

### 3.1 Live data snapshot

| Table | Live rows |
| --- | ---: |
| `products` | 1,137 |
| `selling_units` | 1,137 |
| `product_units` | 26 |
| `sale_items` | 1,984 |
| `sales` | 280 |
| `inventory_transactions` | 3,397 |
| `financial_transactions` | 222 |
| `contacts` | 0 |
| `purchase_bills` / `purchase_bill_items` | 0 |
| `returns` / `return_items` | 0 |
| `expenses` | 0 |
| `expense_categories` | 7 |
| `consultations` / `prescriptions` / items / images | 0 |
| `settings` | 1 |
| `audit_logs` | 73 |

### 3.2 Table ownership classification

| Table | Model | Ownership | Existing company_id | Parent relationship | Relationship integrity | Read paths | Write paths | Isolation risk | Proposed approach |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `products` | `Product` | Organization-owned shared catalog | No | `category_id` | None | Product search/show/reports/POS/purchase pickers | `ProductService`, package derivation | Critical until org-scoped | Add `organization_id`; do **not** add `company_id` if catalog is shared |
| `product_categories` | `Category` | Organization-owned reference | No | None | None | Product forms/lists | `ProductService` | High | Add `organization_id`; unique `(organization_id,name)` |
| `product_units` | `ProductUnit` | Global reference | No | None | None | Product forms/units | Product unit service | Low-medium | Keep global for standard units; org-scope only if custom units are required |
| `product_packaging` | `ProductPackaging` | Inherits product | No | `product_id`, units | FK to product/units | Product details/edit | Packaging derivation | Medium | Inherit product organization; no company_id |
| `selling_units` | `SellingUnit` | Inherits product | No | `product_id` | FK to product | POS/product forms/reports | Product service/derivation | Medium | Inherit product organization; no company_id |
| `contacts` | `Contact` | Company-owned recommended | No | None | None | Contacts, customers, suppliers, patients, payments | `ContactService`, sale/purchase/clinic | Critical | Add `company_id` direct; per-company balances |
| `sales` | `Sale` | Company-owned root | No | `customer_id` | FK to contact only | Sales list/show/print/PDF/reports/dashboard | `SaleService` | Critical | Add `company_id` direct |
| `sale_items` | `SaleItem` | Inherits sale | No | `sale_id`, `product_id` | FK to sale/product | Sale detail/print/reports | `SaleService` | Critical | Inherit company via sale; optional denormalized `company_id` later |
| `purchase_bills` | `PurchaseBill` | Company-owned root | No | `supplier_id` | FK to contact only | Purchases list/show/print/reports | `PurchaseService` | Critical | Add `company_id` direct |
| `purchase_bill_items` | `PurchaseBillItem` | Inherits purchase | No | `purchase_bill_id`, `product_id` | FK to purchase/product | Purchase detail/print/reports | `PurchaseService` | Critical | Inherit via purchase; optional direct later |
| `returns` | `ReturnModel` | Company-owned root | No | polymorphic sale/purchase, contact | No company consistency | Return lists/detail/effects/reports | `ReturnService` | Critical | Add `company_id`; validate reference company |
| `return_items` | `ReturnItem` | Inherits return | No | `return_id`, product | FK to return/product | Return detail | `ReturnService` | Critical | Inherit via return |
| `return_reasons` | `ReturnReason` | Organization-owned reference | No | None | None | Return forms | Seeder/admin | Medium | Add `organization_id`; unique `(organization_id,type,code)` |
| `inventory_transactions` | `InventoryTransaction` | Company-owned stock ledger | No | `product_id` | No company | Inventory lists/ledger/reports | `InventoryService`, legacy return services, stock reconcile | Critical | Add `company_id`; stock balance per company |
| `financial_transactions` | `FinancialTransaction` | Company-owned cash/party ledger | No | contact, linked sale/purchase/return | No company consistency | Payments, ledgers, day book, reports | `CashLedgerService`, payments, sales, purchases, returns, expenses | Critical | Add `company_id`; validate linked records |
| `expenses` | `Expense` | Company-owned root | No | `category_id` | No company | Expense list/detail/reports | `ExpenseController` | Critical | Add `company_id` |
| `expense_categories` | `ExpenseCategory` | Organization-owned reference | No | None | None | Expense forms/lists | `ExpenseController` | Medium | Add `organization_id`; unique `(organization_id,name)` |
| `consultations` | `Consultation` | Company-owned clinical root | No | patient/contact, doctor, sale | No company | Clinic patient/visit/recycle | `ClinicService`/`ConsultationService` | Critical | Add `company_id` |
| `prescriptions` | `Prescription` | Company-owned clinical root | No | consultation, patient | No company | Clinic/visit/images/recycle | Clinic services | Critical | Add `company_id`; validate consultation/patient company |
| `prescription_items` | `PrescriptionItem` | Inherits prescription | No | prescription, sale item | FK only | Visit detail | Clinic services | Critical | Inherit via prescription |
| `prescription_images` | `PrescriptionImage` | Inherits prescription | No | prescription, uploader | FK only | Image API/download | `PrescriptionImageController` | Critical | Inherit via prescription; company check in controller |
| `settings` | `Setting` | Platform/global; organization settings live on organizations | No | None | None | Settings pages/layout | `SettingService` | Medium | Keep global settings; organization settings on `organizations`; company settings deferred |
| `audit_logs` | `AuditLog` | Organization-owned/global | No | user, optional organization | organization_id nullable | Audit UI | Lifecycle, org audit, backup | Medium | Keep organization scope; optional `company_id` for company admin events later |

### 3.3 Platform/global/support tables

No company ownership should be added to:

- `users`, `organizations`, `companies`, `organization_user`, `company_user`, `invitations`
- `password_reset_tokens`, `sessions`
- `roles`, `permissions`, `model_has_roles`, `model_has_permissions`, `role_has_permissions`
- `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`
- `backups`, `restore_runs`
- `migrations`

These are platform/access/support records. Company-scoped audit may add nullable `company_id` later, but it is not required for operational isolation.

### 3.4 Existing unique indexes that will collide

| Table | Current unique constraint | Required multi-company change |
| --- | --- | --- |
| `sales` | `invoice_number` global unique | `(company_id, invoice_number)` |
| `purchase_bills` | `invoice_ref` global unique | `(company_id, invoice_ref)` |
| `returns` | `return_number` global unique | `(company_id, return_number)` |
| `expenses` | `expense_number` global unique | `(company_id, expense_number)` |
| `financial_transactions` | `event_key` global unique | `(company_id, event_key)` |
| `product_categories` | `name` global unique | `(organization_id, name)` |
| `product_units` | `name` global unique | Keep global or `(organization_id, name)` if custom units |
| `expense_categories` | `name` global unique | `(organization_id, name)` |
| `return_reasons` | `(type, code)` global unique | `(organization_id, type, code)` |
| `users` | `email`, `username` global unique | Keep global; platform identity |
| `organizations` | `code` global unique | Keep global |
| `companies` | `(organization_id, code)` | Already organization-scoped |

---

## 4. Query Audit

### 4.1 Global operational queries

Every operational service/query below is unfiltered by company. Route permissions do not change that.

| File:line | Route/execution path | Existing behavior | Risk | Recommended remediation |
| --- | --- | --- | --- | --- |
| `app/Domains/Sales/Services/SaleService.php:71` | `/sales`, reports, POS | Paginates all sales | Critical | Add `where company_id = active` and company index |
| `SaleService.php:259` | `/sales/{id}`, print/PDF/delete | `findOrFail($id)` across all sales | Critical | `findForCompany($id, $companyId)`; return 404 on mismatch |
| `SaleService.php:84,125` | `POST /sales` | Contact/product looked up by ID with no company/organization check | Critical | Validate contact company and product organization |
| `PurchaseService.php:51` | `/purchases` | Paginates all purchase bills | Critical | Company filter |
| `PurchaseService.php:231` | `/purchases/{id}`, print | `findOrFail($id)` | Critical | Company-scoped lookup |
| `PurchaseService.php:61,67,107` | `POST /purchases` | Supplier/product looked up by ID | Critical | Validate supplier company and product organization |
| `PaymentService.php:37` | `/payments` | All financial transactions | Critical | Company filter |
| `PaymentService.php:49,54` | Payments outstanding | All open sales/bills | Critical | Company filter |
| `PaymentService.php:62,108` | Record customer/supplier payment | `findOrFail` by sale/purchase ID | Critical | Validate linked document company |
| `ContactService.php:14,29` | `/contacts` | All contacts | Critical | Company filter |
| `ContactService.php:44,51,62,69,74` | Contact CRUD/ledger | `findOrFail` by contact ID | Critical | Company-scoped contact lookup |
| `InventoryService.php:14–26` | Dashboard/inventory overview | Counts/values all products; stock scalar | Critical | Company stock balances; company-filtered aggregates |
| `InventoryService.php:51–78` | Inventory list | Product query without company | Critical | Company stock join/filter |
| `InventoryService.php:238` | Sale/purchase/return stock movement | Locks product row, not company stock | Critical | Lock `(company_id, product_id)` stock row |
| `InventoryService.php:315–322` | Movement history | All inventory transactions | Critical | Company filter |
| `InventoryService.php:329–335` | Low stock | All products | Critical | Company stock filter |
| `InventoryService.php:341` | Valuation | All products | Critical | Company stock filter |
| `ExpenseController.php:20` | `/expenses` | All expenses | Critical | Company filter |
| `ExpenseController.php:83,92,103,181` | Expense show/edit/update/delete | `findOrFail` by ID | Critical | Company-scoped lookup |
| `ReturnService.php:191,263` | Complete/reverse return | `findOrFail` by return ID | Critical | Company-scoped lookup + reference company check |
| `ReturnService.php:324,344` | Cancel/get return | `findOrFail` by return ID | Critical | Company-scoped lookup |
| `ReturnService.php:380` | Return search | All returns | Critical | Company filter |
| `ReturnService.php:404–406` | Return stock/cost | Product/SaleItem by ID | Critical | Validate product organization and original item company |
| `ReturnService.php:476–477` | Original document adjustment | Sale/Purchase by ID | Critical | Validate reference company |
| `ReturnService.php:494–496` | Original item lookup | SaleItem/PurchaseBillItem by ID | Critical | Validate parent document company |
| `PrescriptionImageController.php:21,48,63,72` | Prescription image API | `findOrFail` by prescription/image ID | Critical | Company-scoped prescription/image lookup |
| `ClinicController.php:93,154,173,191,210` | Clinic visit/consultation/prescription | `findOrFail` by ID | Critical | Company-scoped lookup |
| `DocumentPdfController.php:13` | `/sales/{id}/pdf` | `findOrFail` by sale ID | Critical | Company-scoped sale |
| `ProductController.php:190,206,222` | Product archive/delete paths | `findOrFail` by product ID | High | Organization-scoped product lookup |
| `ProductService.php:23,39` | Product search | All products | High | Organization filter |
| `ProductService.php:46,50` | Product create + opening stock | Product/stock company not set | Critical | Organization product + company stock |
| `ProductService.php:121,170,181,188–190` | Product update/delete/get | Global product IDs | High | Organization-scoped lookup |
| `ProductService.php:197–200` | SKU generation | Global SKU count/exists | High | Organization-scoped SKU generation and unique rule |
| `CashLedgerService.php:30,106,122,177` | Cash ledger/reports | All cash rows global | Critical | Company filter |
| `PartyLedgerService.php:97–203` | Party ledger | All documents/cash for contact, no company | Critical | Company filter and per-company contact balance |
| `RecycleBinController.php:37–146,219–224` | Recycle bin restore/delete | All deleted records by type/ID | Critical | Company-scoped bin and lookup |
| `ReportService.php:49–57` | Report dashboard | All sales/purchases/cash | Critical | Company filters |
| `DashboardReportService.php:21–55` | Dashboard | All sales/purchases/expenses/products | Critical | Company filters |
| `SalesReportService.php:18–184` | Sales reports/exports | All sales/items/expenses | Critical | Company filters in every query/raw SQL |
| `PurchaseReportService.php:16–85` | Purchase reports/exports | All purchase bills/items | Critical | Company filters |
| `FinancialReportService.php:26–181` | Financial/P&L/balance sheet | All sales/purchases/expenses/products/items | Critical | Company filters |
| `DayBookReportService.php:39–179` | Day book | All sales/purchases/expenses/cash/inventory | Critical | Company filters |
| `InventoryReportService.php:28–496` | Inventory/stock/ledger reports | All products/transactions/items | Critical | Company stock/filter |
| `ContactReportService.php:27,53,74,87` | Customer/supplier reports | Contact and aggregates global | Critical | Company filter |
| `ProductReportService.php:24,26` | Product ledger | Product/movements global | High | Organization product + company movements |
| `CashBackfillCommand.php:30–114` | `cash:backfill` | All sales/purchases/expenses global | Critical | Require/iterate company context |
| `PartiesReconcileCommand.php:20` | `parties:reconcile` | All contacts global | Critical | Company filter |
| `StockReconcileCommand.php:17–32` | `stock:reconcile` | All products/ledger global | Critical | Company stock filter |
| `ResetBusinessData.php:45–107` | Reset command | Force-deletes all business data | Critical | Require explicit company/platform guard; never global by default |

### 4.2 IDOR routes with no record ownership

High-risk routes:

- `GET /sales/{id}`, `/sales/{id}/print`, `/sales/{id}/pdf`
- `GET /purchases/{id}`, `/purchases/{id}/print`
- `GET /returns/{id}`, return complete/cancel/reverse
- `GET /contacts/{id}`, contact update/delete
- `GET /expenses/{id}`, expense edit/update/delete
- `GET /payments/print/receipt/{id}`, payment delete
- `GET /clinic/patient/{id}`, `/clinic/visit/{id}`
- Prescription image index/download/delete
- `GET /reports/share/download/{path}`
- Recycle bin restore/permanent delete by type/id

These routes now require company context and action permissions in many cases, but the record lookup itself is global.

---

## 5. Mutation and Relationship Audit

| Mutation path | Cross-company risk | Recommended guard |
| --- | --- | --- |
| `SaleService::create` | Customer by ID; product by ID; no company on sale/items; stock global | Set sale company from context; validate customer company; validate product organization; decrement company stock |
| `PurchaseService::create` | Supplier/product by ID; no company; stock global | Validate supplier company; product organization; set company; increment company stock |
| `PaymentService::recordCustomerPayment` / `recordSupplierPayment` | Sale/purchase by ID; no company; linked cash row global | Validate sale/bill company; set financial transaction company |
| `PaymentController::store` | Manual contact payment by contact ID; no company | Validate contact company; set company |
| `ReturnService::createReturn` | Original sale/purchase/item/product/contact by ID; no company | Validate all references; set return company |
| `ReturnService::completeReturn` / `reverseReturn` | Return ID; linked contact; inventory movements | Company-scoped return; company stock; company cash rows |
| `SaleReturnService::create` (dormant route) | Original sale/product by ID; direct stock mutation bypasses `InventoryService` | Remove or fully migrate before M4; never re-enable without scoping |
| `PurchaseReturnService::create` (unreferenced) | Original purchase/product by ID; direct stock mutation | Remove or fully migrate before M4 |
| `InventoryService::applyMovement` | Product ID; product stock scalar; no company | Company stock row lock; company transaction; company stock update |
| `ProductService::create` | Product/opening stock global | Product organization; company stock row |
| `ProductService::update` / `delete` | Product by ID; stock/status global | Organization-scoped product; company stock handling |
| `ExpenseController::store` / `update` / `destroy` | Category/expense by ID; no company; expense cash row global | Validate category organization; set company on expense/cash |
| `ContactService::create` / `update` / `delete` | Contact by ID; no company; current_balance scalar | Set company; scoped lookup; per-company balance |
| `ClinicController::storeVisit` | Patient/product IDs; creates consultation/sale/prescription | Company on consultation/sale/prescription; validate patient/product |
| `PrescriptionImageController` upload/delete | Prescription/image IDs; storage path only consultation/prescription | Company-scoped prescription; company path prefix optional |
| `CashLedgerService::record` / `reverse` | Financial transaction global; event_key global unique | Company on transaction; unique `(company_id,event_key)` |
| `PartyBalance::apply` | Contact current_balance scalar | Per-company contact balance |
| `RecycleBinController` restore/delete | Global record IDs | Company-scoped lookup; platform-only cross-company operations |
| `ResetBusinessData` | Global force delete | Require explicit company/platform scope |
| `CashBackfillCommand` / `PartiesReconcileCommand` / `StockReconcileCommand` | Global | Require `--company` or iterate companies with explicit context |

### Cross-company relationship risks

- Sale can reference a customer from another company.
- Purchase can reference a supplier from another company.
- Sale/purchase items can reference products from another organization.
- Payment can reference a sale/purchase from another company.
- Return can reference a sale/purchase/contact from another company.
- Inventory adjustment can reference any product.
- Consultation can reference a patient/contact and sale from another company.
- Prescription can reference a consultation/patient from another company.
- Financial transactions can link sale, purchase, return, and contact from different companies.
- Contact current balance is a single scalar across all companies.

---

## 6. Inventory and Stock Audit

### Current behavior

- Stock is `products.stock_quantity`.
- Cost fields are product-level: `average_cost`, `opening_cost`, `last_purchase_cost`, `default_purchase_cost`, `uncosted_qty`.
- `InventoryService::applyMovement`:
  - locks the product row
  - validates negative stock against the product scalar
  - updates `products.stock_quantity`
  - recalculates `products.status`
  - writes `inventory_transactions` without company
- Sales decrement stock through `InventoryService::recordSale`.
- Purchases increment stock through `InventoryService::recordPurchase`.
- Returns restore/reduce stock through `InventoryService::recordReturn`/`recordAdjustment`.
- `ProductService::create` writes opening stock and an `INITIAL` inventory transaction directly.
- `ProductService::update` recalculates product status from the shared stock scalar.
- `SaleReturnService` and `PurchaseReturnService` are legacy alternate paths that directly increment/decrement `products.stock_quantity` and create inventory transactions. `SaleReturnService::search` is reachable via `GET /sales/returns`; its `create` is not currently routed. `PurchaseReturnService` is unreferenced but still exists.
- Inventory reports/dashboard/valuation use the product scalar.
- `StockReconcileCommand` compares product scalar to all inventory transactions globally.
- Concurrency is protected only by the product row lock. There is no company stock row lock.

### Critical conflict

If products remain an organization-level shared catalog (the M1 foundation direction), `company_id` cannot be added to `products` as the stock owner without duplicating products per company. The correct model is:

- **Product catalog:** organization-owned.
- **Inventory balance:** company-owned, keyed by `(company_id, product_id)`.
- **Inventory ledger:** company-owned `inventory_transactions.company_id`.
- **Warehouse:** future optional third dimension; do not introduce in M4.

### Recommended stock model

```text
products (organization-owned catalog)
  id, organization_id, name, sku, category_id, ...

company_product_stock
  id
  company_id
  product_id
  stock_quantity
  uncosted_qty
  average_cost
  last_purchase_cost
  status
  unique(company_id, product_id)
  index(company_id, status)

inventory_transactions
  id
  company_id
  product_id
  quantity
  running_balance
  ...
```

Transition:

1. Add `company_product_stock`.
2. Backfill existing product stock/cost/status into the default company row.
3. Refactor `InventoryService` to lock and update `company_product_stock`.
4. Refactor ProductService opening stock.
5. Refactor sale/purchase/return services.
6. Refactor inventory reports, valuation, low stock, dashboard, and stock reconciliation.
7. Keep `products.stock_quantity`/cost fields temporarily as legacy; deprecate and drop only after all writes use company stock.

Do **not** add a warehouse dimension in M4 unless separately approved. Company stock can later be split into warehouses with a migration and ledger backfill.

---

## 7. Authorization Audit

### What works

- Company routes require authentication and company context.
- `CompanyContext` resolves active company + membership.
- Company permission middleware covers most sensitive actions after M3-0.
- Organization routes are independent of company context.
- Platform administration is separate.

### What is missing

- **Record ownership is not checked.** Company context only establishes who the user is, not which records belong to the company.
- **Service-layer authorization is absent.** Controllers may check action permissions, but services query global records.
- **Reports and exports bypass action-level company scoping.**
- **Background commands have no context.**
- **Settings are global.**
- **Company context is not passed into operational services.**

### Route/authorization matrix summary

| Area | Context | Permission exists | Record company check |
| --- | --- | --- | --- |
| Sales list/create/show/print/PDF/delete | company | yes | no |
| Purchases list/create/show/print/delete | company | yes | no |
| Payments | company | yes | no |
| Returns | company | yes | no |
| Inventory/products | company | yes | no |
| Expenses | company | yes | no |
| Contacts | company | yes | no |
| Clinic | company | yes | no |
| Prescription images | company | yes | no |
| Reports/exports | company | yes | no |
| Recycle bin/utilities | company + platform | platform | no |
| Settings | company + platform | platform | not applicable |
| Organization administration | organization | org admin | not applicable |
| Platform provisioning | platform | platform | not applicable |

---

## 8. Migration and Backfill Strategy

### 8.1 Existing data

- Live installation has one default organization and one `MAIN` company.
- Existing operational data predates company ownership.
- The default organization/company is the only safe initial owner for existing records.
- `DEFAULT`/`MAIN` must remain migration identifiers, not hard-coded application IDs. Backfill must look them up.

### 8.2 Ownership decisions

| Table group | Proposed ownership | Migration |
| --- | --- | --- |
| Products, categories, selling units, packaging | Organization-owned shared catalog | Add `organization_id` to products/categories; backfill default org; no company_id |
| Units | Global reference | No change unless custom units are approved |
| Contacts | Company-owned | Add `company_id`; backfill default company |
| Sales, purchases, expenses, returns | Company-owned roots | Add `company_id`; backfill default company |
| Sale items, purchase items, return items | Inherit parent | No direct company_id initially; optional denormalization later |
| Financial transactions | Company-owned | Add `company_id`; backfill default company |
| Inventory transactions | Company-owned | Add `company_id`; backfill default company |
| Product stock | Company-owned balance | New `company_product_stock`; backfill default company |
| Consultations, prescriptions | Company-owned | Add `company_id`; backfill default company |
| Prescription items/images | Inherit prescription | No direct company_id initially |
| Expense categories, return reasons | Organization-owned reference | Add `organization_id`; backfill default org |
| Settings | Global + organization settings | No company_id; company settings deferred |
| Audit logs | Organization-owned | Keep organization_id; optional company_id later |
| Backups/restore/cache/jobs/sessions/roles/permissions | Global/platform | No change |

### 8.3 Expand/contract plan

1. **Expand:** add nullable `company_id`/`organization_id` columns and indexes.
2. **Backfill:** assign existing company-owned records to the default company; existing catalog records to the default organization.
3. **Stock:** create `company_product_stock`; backfill from product scalar for the default company.
4. **New writes:** deploy code that always writes company/organization ownership from context.
5. **Validate:** run integrity queries to find null ownership and cross-company references.
6. **Constrain:** add NOT NULL, foreign keys, and composite unique indexes.
7. **Deprecate:** keep legacy product stock columns until read/write migration is proven; then remove in a later migration.

### 8.4 Unique index changes

- Drop global unique indexes and replace with company-scoped composites after backfill.
- Do not create the new unique constraints while old duplicates exist; existing data is single-company, so migration is feasible.
- `financial_transactions.event_key` must become `(company_id, event_key)`.
- Product/category/reason reference uniqueness becomes organization-scoped where appropriate.

### 8.5 Rollback

- Keep new columns nullable during rollout to allow rollback without data loss.
- A rollback before multi-company writes can copy `company_product_stock` back to product columns.
- After real multi-company writes exist, rollback requires a deliberate data migration; do not simply drop company_id.
- Never delete operational records during rollback.

---

## 9. Proposed M4 Architecture

### 9.1 Company ownership

- **Company-owned roots:** contacts, sales, purchase_bills, expenses, returns, financial_transactions, inventory_transactions, consultations, prescriptions.
- **Inherited children:** sale_items, purchase_bill_items, return_items, prescription_items, prescription_images.
- **Organization-owned shared:** products, product_categories, selling_units, product_packaging, expense_categories, return_reasons.
- **Global/platform:** users, organizations, companies, memberships, invitations, settings, backups, jobs, cache, sessions, roles/permissions, migrations.
- **New:** `company_product_stock` for company inventory balances.

### 9.2 Query isolation

Recommend **explicit service-level company scoping**, not blanket global scopes initially.

Why not global scopes first:

- Raw SQL and aggregates bypass Eloquent scopes.
- Reports/dashboards use many direct queries.
- Background commands have no company context.
- Some queries need cross-company/platform access.
- The existing `Product` model already has an `notArchived` global scope; adding a company scope can compose poorly with `withArchived`, `withTrashed`, and report queries.
- Silent filtering is harder to audit than explicit `where company_id = ?`.

Recommended primitives:

```text
CompanyContext
  -> activeCompanyId()

CompanyOwned trait / scope
  -> forCompany($query, $companyId)
  -> findForCompany($id, $companyId)

CompanyQuery / repository helpers
  -> apply explicit company filter
  -> fail closed when context is missing
```

Rules:

- Every operational read/write service receives a company id or `CompanyContext`.
- Every company-owned root query explicitly filters `company_id`.
- Every `findOrFail` becomes a company-scoped lookup.
- Shared catalog queries filter `organization_id`, not company_id.
- Child tables are loaded through parent company scope.
- Raw SQL report queries include explicit company predicates.
- Global scopes can be introduced later as defense-in-depth after every path is migrated and proven. If introduced, provide explicit `withoutCompanyScope` for platform/backfill/reporting.

### 9.3 Mutation isolation

- Company id always comes from `CompanyContext`, never request payload.
- Validate every referenced record:
  - contact/sale/purchase/return must match active company
  - product must match active company's organization
  - category/reason must match organization/global reference
  - linked financial/cash rows must match company
- Set company on root records inside the transaction.
- Child records inherit parent company; validate parent before insert.
- Lock company stock rows, not product rows.
- Return/payment/expense reversals must be company-scoped.
- Reject cross-company references with 404/422, not silent fallback.

### 9.4 Relationship integrity

- Add `company_id` foreign key to company-owned roots.
- Add `(company_id, id)`/`(company_id, invoice_number)` indexes.
- Composite foreign keys are optional; service validation is required because polymorphic returns cannot use simple FKs.
- Add integrity queries/tests for:
  - sale items whose sale company differs
  - financial transactions whose linked documents differ
  - inventory transactions whose product company stock differs
  - return references outside company
- For polymorphic references (`returns.reference_type/reference_id`), validate in service and store company_id on the return itself.

### 9.5 Authorization

- Existing company permission middleware remains.
- Add ownership checks in policies/services after permission checks.
- A company role grants capability, not access to arbitrary record IDs.
- Platform admins may need explicit cross-company support tooling; do not grant it implicitly.
- Organization roles never authorize company operational data.

### 9.6 Exceptions

- Platform/global tables remain unscoped.
- Organization-owned catalog is shared across companies in the organization.
- Organization settings are on `organizations`; company settings deferred.
- Audit logs remain organization-scoped; company_id optional.
- Backups/restores/jobs remain platform-level; commands must explicitly choose a company where needed.

### 9.7 Background processing

- Commands/jobs must accept an explicit `company_id` or iterate companies with an explicit context.
- `cash:backfill`, `parties:reconcile`, `stock:reconcile`, and reset operations must not run globally by default.
- Scheduled jobs that operate on one company must set a company context before querying.
- Cross-company platform jobs require platform authorization and audit.

### 9.8 Testing

- Two-company fixture for every operational feature.
- Assert list/search/dashboard/report/export only include active company.
- Assert show/print/pdf/download return 404 for foreign IDs.
- Assert create/update/delete reject foreign contact/product/sale/purchase/return.
- Assert stock is independent per company.
- Assert payments/returns/expenses cannot link across companies.
- Assert commands require/iterate company context.
- Assert no company context fails closed.

---

## 10. Critical Risks

| Risk | Severity | Evidence |
| --- | --- | --- |
| No company ownership on operational roots | Critical | No company_id outside foundation; services query globally |
| Product stock scalar shared across companies | Critical | `products.stock_quantity`, `InventoryService` |
| Contact balance scalar shared across companies | Critical | `contacts.current_balance`, `PartyBalance` |
| Global invoice/return/expense/event uniqueness | Critical | Unique indexes verified |
| Record IDOR on show/print/pdf/download | Critical | `findOrFail` paths |
| Reports/dashboards/exports global | Critical | Report services |
| Payments/returns link cross-company documents | Critical | PaymentService/ReturnService |
| Recycle bin/commands global | Critical | RecycleBinController, console commands |
| Prescription image/files global | Critical | PrescriptionImageController |
| Product catalog has no organization scope | High | `products` schema |
| Expense service empty/controller-heavy | High | `ExpenseService` stub |
| Legacy return services bypass inventory service | High | `SaleReturnService`, `PurchaseReturnService` |
| Cash/party ledgers global | High | Ledger services |
| Global SKU/invoice generation | High | `ProductService`, `ReturnService` |
| Settings global | Medium | `SettingService` |
| Audit logs lack company_id | Medium | `audit_logs` schema |
| Global scopes risk | Medium | Existing `Product::notArchived` |

---

## 11. M4 Implementation Roadmap

### M4-A — Ownership and migrations

**Scope:** Add nullable company/organization ownership columns, `company_product_stock`, FK/index scaffolding, and backfill for the default company/organization. No operational read/write behavior change yet.

**Dependencies:** M3 complete.

**Likely files:** new migrations; `Product`, `Contact`, `Sale`, `SaleItem`, `PurchaseBill`, `PurchaseBillItem`, `ReturnModel`, `ReturnItem`, `InventoryTransaction`, `FinancialTransaction`, `Expense`, `ExpenseCategory`, `ReturnReason`, `Consultation`, `Prescription`, `PrescriptionItem`, `PrescriptionImage`, `Category`.

**Migrations:**
- Add nullable `company_id` to company-owned roots.
- Add nullable `organization_id` to shared catalog/reference tables.
- Create `company_product_stock`.
- Backfill existing records to default organization/company.
- Add indexes; defer NOT NULL/unique replacements until code is ready.

**Security:** No new access paths; backfill only.

**Tests:** Schema/backfill tests; verify default ownership; verify no null ownership after backfill.

**Acceptance:** All existing records have correct default ownership; no behavior changes; app tests pass.

**Exclusions:** No query filtering yet; no warehouse; no company settings.

### M4-B — Read/query isolation

**Scope:** Make operational reads company-scoped: lists, detail, print/PDF, dashboard, reports, exports, dropdowns, autocomplete, APIs.

**Dependencies:** M4-A.

**Likely files:** `SaleService`, `PurchaseService`, `ContactService`, `ExpenseController`, `InventoryService`, `ReturnService`, report services, `DocumentPdfController`, `ReportShareController`, `PrescriptionImageController`, `ClinicController`, `RecycleBinController`.

**Migrations:** Add company indexes as needed; no new tables unless stock work requires.

**Security:** Company-scoped `findForCompany`; 404 for foreign IDs; raw SQL report predicates.

**Tests:** Two-company list/detail/report/export tests; cross-company IDOR tests; dashboard isolation.

**Acceptance:** No operational read returns records from another company.

**Exclusions:** Mutation enforcement; stock table refactor may overlap M4-E.

### M4-C — Mutation and relationship isolation

**Scope:** Enforce company ownership on create/update/delete and all relationship IDs.

**Dependencies:** M4-B.

**Likely files:** `SaleService`, `PurchaseService`, `PaymentService`, `ReturnService`, `InventoryService`, `ProductService`, `ContactService`, `ExpenseController`, `ClinicController`, `ConsultationService`, `CashLedgerService`, `PartyBalance`.

**Migrations:** Add NOT NULL/FK after data validation; company-scoped unique indexes.

**Security:** Reject cross-company customer/supplier/product/sale/purchase/return/payment references; set company from context.

**Tests:** Cross-company mutation rejection; relationship integrity; stock/payment/return tests.

**Acceptance:** No cross-company record can be created, updated, deleted, or linked.

**Exclusions:** Warehouse; company settings; business modules.

### M4-D — IDOR and resource security

**Scope:** Harden show/print/PDF/download, prescription images, report share/download, recycle bin, and other direct-resource endpoints.

**Dependencies:** M4-C.

**Likely files:** `DocumentPdfController`, `SaleController`, `PurchaseController`, `ReturnWorkflowController`, `PrescriptionImageController`, `ReportShareController`, `RecycleBinController`, `ContactController`, `ExpenseController`, `PaymentController`.

**Migrations:** None required beyond ownership columns/indexes.

**Security:** Company-scoped lookup; file path/tenant validation; report artifact ownership; no hidden-button-only protection.

**Tests:** Foreign ID 404/403 tests; file/image cross-company tests; report artifact tests.

**Acceptance:** Guessing another company’s record/image/report ID cannot expose data or files.

**Exclusions:** Platform-level cross-company admin tooling.

### M4-E — Inventory isolation

**Scope:** Move stock/cost/status from product scalar to `company_product_stock`; refactor inventory writes/reads.

**Dependencies:** M4-A/B/C.

**Likely files:** `InventoryService`, `ProductService`, sale/purchase/return services, inventory reports, dashboard, stock reconcile command, product forms.

**Migrations:** `company_product_stock`; backfill; indexes; later remove/deprecate product stock columns.

**Security:** Company stock lock; company inventory transaction; product organization validation.

**Tests:** Independent stock per company; sale/purchase/return effects; insufficient stock per company; inventory reports; concurrency.

**Acceptance:** Two companies can hold different stock for the same catalog product without interference.

**Exclusions:** Warehouses, stock transfers, manufacturing.

### M4-F — Frontend and application context integration

**Scope:** Ensure frontend uses active company context for all operational data; company switcher refresh; POS session storage; no stale cross-company data.

**Dependencies:** M4-B/C.

**Likely files:** Inertia shared props, `CompanySwitcher`, POS storage, operational pages/components, query filters.

**Migrations:** None.

**Security:** Frontend visibility is not authorization; server ownership remains authoritative.

**Tests:** Inertia props, switch clears POS state, page data isolation, build.

**Acceptance:** Switching companies never leaves stale records or POS state from the previous company.

**Exclusions:** Full UI redesign.

### M4-G — Regression and final verification

**Scope:** Complete isolation test suite, full regression, performance/index review, documentation, and final audit.

**Dependencies:** M4-A–F.

**Migrations:** Final NOT NULL/unique/FK cleanup after verification.

**Security:** Cross-company test matrix, command context tests, file/IDOR tests.

**Tests:** Full suite; two-company fixtures; concurrency; report/export; command; frontend build.

**Acceptance:** All operational data paths are company-isolated; no cross-company access; full suite documented.

**Exclusions:** M5+ modules.

---

## 12. Acceptance Criteria

M4 is complete only when:

1. Every company-owned root record has a non-null company_id.
2. Every company-owned query is explicitly company-scoped.
3. Every direct record lookup rejects foreign company IDs.
4. Every create/update/delete validates company ownership of all linked records.
5. Inventory stock/cost is company-specific.
6. Contact balances are company-specific.
7. Reports/dashboards/exports are company-scoped.
8. Company-scoped unique indexes replace global collisions.
9. Background commands require/iterate explicit company context.
10. Cross-company tests pass for sales, purchases, payments, returns, expenses, contacts, inventory, clinic, reports, and files.
11. The full suite is run and pre-existing failures are distinguished.

---

## 13. Evidence and Assumptions

### Verified evidence

- Live `information_schema` scan: no operational `company_id` or `organization_id` outside foundation tables.
- 44 base tables; 23 operational/business-support tables; 21 platform/access/support tables.
- 165 routes; 159 authenticated; 127 company-context routes.
- `CompanyContext` usage limited to middleware, Inertia, authorization, and company management.
- Product stock/cost fields are product-level.
- Contact balance is contact-level.
- Global unique indexes listed above.
- Query and mutation line references from the repository.

### Assumptions requiring approval

1. **Product catalog is organization-owned shared.** This follows the M1 foundation direction. If each company needs an independent catalog, the migration changes materially.
2. **Contacts are company-owned for M4.** This is the simplest safe isolation. If shared customer identity across companies is required, use an organization-level contact identity plus company-scoped balances/roles instead.
3. **Expense categories and return reasons are organization-owned reference data.** If they should be company-specific or global, adjust the migration.
4. **Company stock is the M4 stock scope.** Warehouses are explicitly deferred.
5. **Company settings remain deferred.** Global settings stay global; organization settings stay on `organizations`.
6. **Platform cross-company reporting is not introduced in M4.** If needed, it requires an explicit platform permission and audit.

### Uncertainties

- Whether products should be shared or duplicated per company is a product decision; this audit recommends shared organization catalog + company stock.
- Whether contacts should be shared or company-owned is a product decision; this audit recommends company-owned for M4.
- Whether expense categories/return reasons should be organization-owned or global is a product decision.
- Whether company settings are required in M4 or can remain deferred.

---

## 14. Files Created/Updated

Created:

- `docs/architecture/m4-0-operational-company-isolation-audit.md`
- `docs/architecture/m4-operational-isolation-matrix.md`

Updated:

- `docs/architecture/m3-organization-multi-user-audit.md` — M4 planning reference.
- `docs/architecture/m3-authorization-foundation.md` — M4 follow-up reference.
- `docs/architecture/m3-a-organization-administration.md` — M4 follow-up reference.

No application code, database, migration, route, configuration, frontend, or test changes were made.

---

## 15. Final Statement

M4 is **not** a mechanical database migration. The critical decisions are:

- shared organization product catalog vs company-owned catalog
- company stock table vs product company_id
- company-owned contacts vs shared contact identity
- explicit service-level scoping vs global scopes
- company-scoped unique identifiers
- background command context

The recommended direction is:

**Organization-owned shared product catalog + company-owned inventory balances + company-owned operational roots + explicit company-scoped queries + service-layer relationship validation + company-scoped unique indexes.**

This audit is the authoritative M4-0 baseline.
