# Invenos M4 — Operational Isolation Matrix

**Status:** M4-A through M4-G implemented — M4 complete  
**Baseline:** M1–M3 complete; operational ownership backfilled; read, write, record access, stock and frontend isolation implemented  
**Companion audit:** `docs/architecture/m4-0-operational-company-isolation-audit.md`  
**M4-B detail:** `docs/architecture/m4-b-company-read-isolation.md`  
**M4-C detail:** `docs/architecture/m4-c-operational-write-isolation.md`  
**M4-D detail:** `docs/architecture/m4-d-record-access-isolation.md`  
**M4-E detail:** `docs/architecture/m4-e-company-stock-isolation.md`  
**M4-F detail:** `docs/architecture/m4-f-frontend-company-context.md`  
**M4-G detail:** `docs/architecture/m4-g-final-cleanup-and-integrity.md`

---

## 1. Implementation Status

| Area | Status |
| --- | --- |
| Operational `company_id` columns | **M4-A IMPLEMENTED (nullable/backfilled, not enforced)** |
| Organization ownership on shared catalog | **M4-A IMPLEMENTED (nullable/backfilled, not enforced)** |
| Company-specific inventory balances | **M4-E IMPLEMENTED; `company_product_stock` is authoritative, product scalar retained as mirror** |
| Company-specific contact balances | **M4-A ownership added; balance behavior unchanged** |
| Company-scoped queries | **M4-B IMPLEMENTED (model scopes + raw-SQL report filters)** |
| Company-scoped mutations | **M4-C IMPLEMENTED (guard + scoped lookups)** |
| Record-level IDOR protection | **M4-D IMPLEMENTED (show/print/PDF/share/recycle/audit)** |
| Company-scoped unique indexes | **M4-G IMPLEMENTED (including organization-scoped product SKU)** |
| Background command company context | **M4-G IMPLEMENTED (cash/parties/stock company options)** |
| Company-scoped reports/exports | **M4-B IMPLEMENTED** |

See `docs/architecture/m4-a-operational-ownership.md` for the ownership layer,
`docs/architecture/m4-b-company-read-isolation.md` for read isolation,
`docs/architecture/m4-c-operational-write-isolation.md` for write isolation,
`docs/architecture/m4-d-record-access-isolation.md` for record/artifact access,
`docs/architecture/m4-e-company-stock-isolation.md` for company stock and cost,
`docs/architecture/m4-f-frontend-company-context.md` for frontend state, and
`docs/architecture/m4-g-final-cleanup-and-integrity.md` for final cleanup.

---

## 2. Table Ownership Matrix

| Table | Ownership | Company ID | Parent / inheritance | Proposed approach | Isolation risk |
| --- | --- | --- | --- | --- | --- |
| `products` | Organization catalog | No | Category | Add `organization_id`; shared across companies | Critical until org-scoped |
| `product_categories` | Organization reference | No | — | Add `organization_id`; unique `(organization_id,name)` | High |
| `product_units` | Global reference | No | — | Keep global for standard units | Low-medium |
| `product_packaging` | Inherits product | No | `product_id` | Inherit product organization | Medium |
| `selling_units` | Inherits product | No | `product_id` | Inherit product organization | Medium |
| `contacts` | Company-owned | Add | — | Direct `company_id`; per-company balance | Critical |
| `sales` | Company-owned root | Add | Customer | Direct `company_id`; customer company match | Critical |
| `sale_items` | Inherits sale | No initially | `sale_id`, `product_id` | Inherit sale company; optional denormalized company_id later | Critical |
| `purchase_bills` | Company-owned root | Add | Supplier | Direct `company_id`; supplier company match | Critical |
| `purchase_bill_items` | Inherits purchase | No initially | `purchase_bill_id`, `product_id` | Inherit purchase company | Critical |
| `returns` | Company-owned root | Add | Sale/purchase polymorphic | Direct `company_id`; reference company match | Critical |
| `return_items` | Inherits return | No initially | `return_id`, product | Inherit return company | Critical |
| `return_reasons` | Organization reference | No | — | Add `organization_id`; unique `(organization_id,type,code)` | Medium |
| `inventory_transactions` | Company-owned ledger | Add | Product | Direct `company_id`; company stock balance | Critical |
| `financial_transactions` | Company-owned ledger | Add | Contact + linked documents | Direct `company_id`; linked record company match | Critical |
| `expenses` | Company-owned root | Add | Category | Direct `company_id` | Critical |
| `expense_categories` | Organization reference | No | — | Add `organization_id`; unique `(organization_id,name)` | Medium |
| `consultations` | Company-owned root | Add | Patient/contact, doctor, sale | Direct `company_id` | Critical |
| `prescriptions` | Company-owned root | Add | Consultation, patient | Direct `company_id`; validate consultation/patient | Critical |
| `prescription_items` | Inherits prescription | No initially | `prescription_id`, sale item | Inherit prescription company | Critical |
| `prescription_images` | Inherits prescription | No initially | `prescription_id` | Inherit prescription company; controller check | Critical |
| `settings` | Global/platform + organization settings | No | — | Global settings remain; organization settings on organizations; company settings deferred | Medium |
| `audit_logs` | Organization-owned | No | Organization | Keep organization_id; optional company_id later | Medium |

### Platform/global tables — no company ownership

`users`, `organizations`, `companies`, `organization_user`, `company_user`, `invitations`, `password_reset_tokens`, `sessions`, `roles`, `permissions`, `model_has_roles`, `model_has_permissions`, `role_has_permissions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`, `backups`, `restore_runs`, `migrations`.

---

## 3. Company-Scoped Route Matrix

> **M4-B update:** the “Status” columns below describe the original audit baseline.
> Read/list/show/print/report/export paths are now company/organization scoped by
> `docs/architecture/m4-b-company-read-isolation.md`. Rows marked “Not implemented”
> still apply to mutations, cross-company foreign-key validation, and deeper IDOR
> hardening scheduled for M4-C/M4-D.

All 127 company-context routes enforce authentication, company context, and (where configured) company permissions. M4-B adds read-side record ownership; write-side ownership validation is still pending.

### Sales / purchases / payments / returns

| Route group | Company context | Permission | Record company check | Status |
| --- | --- | --- | --- | --- |
| `/sales` list | yes | `sales.view` | no | Not implemented |
| `/sales/{id}` show | yes | `sales.view` | no | Not implemented |
| `/sales/{id}/print`, `/pdf` | yes | `sales.print_invoice` | no | Not implemented |
| `/sales` create | yes | `sales.create` | no | Not implemented |
| `/sales/{id}` delete | yes | `sales.delete` + lifecycle | no | Not implemented |
| `/purchases` list | yes | `purchases.view` | no | Not implemented |
| `/purchases/{id}` show/print | yes | `purchases.view`/`purchases.print` | no | Not implemented |
| `/purchases` create | yes | `purchases.create` | no | Not implemented |
| `/purchases/{id}` delete | yes | `purchases.delete` + lifecycle | no | Not implemented |
| `/payments` | yes | `payments.view/create/delete` | no | Not implemented |
| `/payments/print/receipt/{id}` | yes | `payments.view` | no | Not implemented |
| `/returns/*` | yes | `returns.view/manage` | no | Not implemented |
| `/sales/returns`, `/purchases/returns` | yes | `returns.view` | no | Not implemented |

### Inventory / products / contacts / expenses / clinic

| Route group | Company context | Permission | Record company check | Status |
| --- | --- | --- | --- | --- |
| `/inventory` and reports | yes | `inventory.view` | no | Not implemented |
| `/inventory/adjust` | yes | `inventory.adjust_stock` | no | Not implemented |
| `/inventory/product/{id}` and mutation | yes | product permissions | no | Not implemented |
| `/contacts` and CRUD | yes | `contacts.*` | no | Not implemented |
| `/expenses` and CRUD | yes | `expenses.*` | no | Not implemented |
| `/clinic` and visits | yes | `clinic.view/manage` | no | Not implemented |
| Prescription image API | yes | `clinic.view/manage` | no | Not implemented |

### Reports / utilities / settings

| Route group | Company context | Permission | Record company check | Status |
| --- | --- | --- | --- | --- |
| `/reports/*` and exports | yes | `reports.view/print/export` | no | Not implemented |
| `/reports/share/*` | yes | `reports.export` | no | Not implemented |
| `/utilities/recycle-bin/*` | yes | platform utilities + lifecycle | no | Not implemented |
| `/settings/*` | yes | platform settings | not applicable | Global by design |

---

## 4. Query Risk Matrix

> **M4-B update:** Eloquent read paths listed here are covered by the model scopes;
> raw report queries have explicit company/organization predicates. Mutation
> validation rows remain M4-C work.

| File:line | Query path | Risk | Required isolation |
| --- | --- | --- | --- |
| `SaleService.php:71` | Sales list | Critical | `company_id` filter |
| `SaleService.php:259` | Sale show/print/PDF | Critical | company-scoped find |
| `SaleService.php:84,125` | Sale create references | Critical | contact company/product org validation |
| `PurchaseService.php:51,231` | Purchase list/detail | Critical | company filter/find |
| `PurchaseService.php:61,67,107` | Purchase create references | Critical | supplier company/product org validation |
| `PaymentService.php:37,49,54` | Payments/outstanding | Critical | company filter |
| `PaymentService.php:62,108` | Payment recording | Critical | linked sale/bill company |
| `ContactService.php:14,29` | Contact list | Critical | company filter |
| `ContactService.php:44,51,62,69,74` | Contact CRUD | Critical | company-scoped find |
| `InventoryService.php:14–26` | Inventory overview | Critical | company stock |
| `InventoryService.php:51–78` | Inventory list | Critical | company stock |
| `InventoryService.php:238` | Stock movement | Critical | company stock lock |
| `InventoryService.php:315–322` | Movement history | Critical | company filter |
| `InventoryService.php:329–341` | Low stock/valuation | Critical | company stock |
| `ExpenseController.php:20,83,92,103,181` | Expense list/CRUD | Critical | company filter/scoped find |
| `ReturnService.php:191,263,324,344,380` | Return lifecycle/search | Critical | company filter/scoped find |
| `ReturnService.php:404–406,476–477,494–496` | Return relationships | Critical | reference company validation |
| `PrescriptionImageController.php:21,48,63,72` | Prescription images | Critical | company-scoped prescription/image |
| `ClinicController.php:93,154,173,191,210` | Clinic records | Critical | company-scoped lookup |
| `DocumentPdfController.php:13` | Sale PDF | Critical | company-scoped sale |
| `ProductService.php:23,39,46,50,121–200` | Product catalog/stock | High-critical | organization scope + company stock |
| `CashLedgerService.php:30,106,122,177` | Cash ledger | Critical | company filter |
| `PartyLedgerService.php:97–203` | Party ledger | Critical | company filter/per-company balance |
| `ReportService.php:49–57` | Report dashboard | Critical | company filters |
| `DashboardReportService.php:21–55` | Dashboard | Critical | company filters |
| `SalesReportService.php:18–184` | Sales reports/exports | Critical | company filters |
| `PurchaseReportService.php:16–85` | Purchase reports/exports | Critical | company filters |
| `FinancialReportService.php:26–181` | Financial reports | Critical | company filters |
| `DayBookReportService.php:39–179` | Day book | Critical | company filters |
| `InventoryReportService.php:28–496` | Inventory reports | Critical | company stock/filter |
| `ContactReportService.php:27,53,74,87` | Contact reports | Critical | company filter |
| `ProductReportService.php:24,26` | Product ledger | High | organization product/company movements |
| `RecycleBinController.php:37–146,219–224` | Recycle bin | Critical | company-scoped lookup |
| `CashBackfillCommand.php:30–114` | Cash backfill | Critical | explicit company context |
| `PartiesReconcileCommand.php:20` | Party reconcile | Critical | company filter |
| `StockReconcileCommand.php:17–32` | Stock reconcile | Critical | company stock |
| `ResetBusinessData.php:45–107` | Reset data | Critical | explicit platform/company guard |

---

## 5. Mutation Risk Matrix

| Mutation | Risk | Required isolation |
| --- | --- | --- |
| Sale create | Critical | Company from context; customer company; product org; company stock |
| Sale update/delete | Critical | Company-scoped sale; stock/cash reversal company |
| Purchase create | Critical | Company; supplier company; product org; company stock |
| Purchase update/delete | Critical | Company-scoped bill; stock/cash reversal company |
| Payment record | Critical | Company; linked sale/bill company |
| Payment delete/reverse | Critical | Company-scoped transaction/document |
| Return create/complete/reverse/cancel | Critical | Company; original document/item/contact company; company stock/cash |
| Inventory adjustment | Critical | Company stock; product org |
| Product create/update/delete | High-critical | Organization product; company stock for opening/stock |
| Contact create/update/delete | Critical | Company on contact; per-company balance |
| Expense create/update/delete | Critical | Company on expense/cash; category org |
| Clinic visit/consultation/prescription | Critical | Company on clinical roots; patient/product org |
| Prescription image upload/delete | Critical | Company-scoped prescription; storage path |
| Cash ledger record/reverse | Critical | Company on financial transaction; company event key |
| Party balance update | Critical | Per-company contact balance |
| Recycle bin restore/delete | Critical | Company-scoped record |
| Background commands | Critical | Explicit company context |
| Reset data | Critical | Explicit platform/company guard |

---

## 6. Parent–Child Relationships

| Parent | Children | Ownership rule |
| --- | --- | --- |
| Product | `selling_units`, `product_packaging`, `inventory_transactions` | Catalog shared by organization; inventory transactions company-owned |
| Sale | `sale_items`, `financial_transactions`, linked returns | Sale company; items inherit; financial transactions direct company and must match |
| PurchaseBill | `purchase_bill_items`, `financial_transactions`, linked returns | Purchase company; items inherit; financial transactions direct company and must match |
| ReturnModel | `return_items`, `financial_transactions` | Return company; items inherit; cash rows direct company and must match |
| Contact | sales, purchases, financial transactions, consultations, prescriptions | Contact company; all linked records must match |
| Consultation | prescriptions, sale | Consultation company; prescription/sale must match |
| Prescription | prescription_items, prescription_images | Prescription company; children inherit |
| Category | products | Organization-owned category; product organization must match |
| ExpenseCategory | expenses | Organization-owned category; expense company must belong to organization |
| ReturnReason | returns/return_items | Organization-owned reason; return company must belong to organization |
| CompanyProductStock (new) | — | Company + product, unique; inventory movements must match |

### Cross-company consistency rules

- `sales.customer_id` → customer company = sale company.
- `purchase_bills.supplier_id` → supplier company = purchase company.
- `sale_items.product_id` → product organization = sale company's organization.
- `purchase_bill_items.product_id` → product organization = purchase company's organization.
- `returns.reference` → original sale/purchase company = return company.
- `returns.contact_id` → contact company = return company.
- `return_items.product_id` → product organization = return company's organization.
- `financial_transactions.contact_id` → contact company = transaction company.
- `financial_transactions.linked_sale_id` / `linked_purchase_id` / `linked_return_id` → company match.
- `inventory_transactions.product_id` → product organization; transaction company = stock company.
- `consultations.patient_id` / `sale_id` → company match.
- `prescriptions.consultation_id` / `patient_id` → company match.
- `prescription_images.prescription_id` → prescription company.
- `expenses.category_id` → category organization = expense company's organization.

---

## 7. Enforcement Recommendations

### Primary enforcement

Use explicit company scoping in service/query layers:

- `CompanyContext` supplies active company id.
- Company-owned models expose `scopeForCompany` / `findForCompany`.
- Every service read/write accepts company id.
- Every `findOrFail` is replaced by a company-scoped lookup.
- Company id comes from context, never request input.
- Shared catalog queries filter `organization_id`.

### Global scopes

**Do not add blanket global company scopes in M4-A.**

Reasons:

- Raw SQL report queries bypass Eloquent scopes.
- Console commands and jobs have no request context.
- Existing `Product::notArchived` global scope shows composition risk.
- Platform/backfill/reporting need cross-company access.
- Silent filtering is harder to audit.

Consider global scopes only after every path is company-aware and provide explicit bypass for platform/backfill. Until then, explicit filters are mandatory.

### Database

- Add `company_id`/`organization_id` FKs.
- Add company-scoped indexes:
  - `(company_id, date)`
  - `(company_id, status)`
  - `(company_id, contact_id)`
  - `(company_id, product_id)`
  - `(company_id, invoice_number)` unique
- Replace global unique constraints with company-scoped composites.
- Add `company_product_stock` unique `(company_id, product_id)`.

### Authorization

- Keep existing company permission middleware.
- Add ownership checks after permission checks.
- Permission grants capability; ownership grants record access.
- Platform cross-company access requires explicit platform permission and audit.

### Background processing

- Commands accept `--company` or iterate companies with explicit context.
- Jobs carry `company_id` and set context.
- Reset/backfill commands must never run globally by default.

---

## 8. M4 Phase Ownership

| Phase | Responsibility |
| --- | --- |
| M4-A | Add ownership columns, organization catalog scope, `company_product_stock`, backfill, indexes |
| M4-B | Company-scoped reads, reports, dashboards, exports |
| M4-C | Company-scoped mutations and relationship validation |
| M4-D | Record-level IDOR and file/report resource security |
| M4-E | Company inventory balances, stock/cost/status refactor |
| M4-F | Frontend company context and stale-data prevention |
| M4-G | Full isolation regression and final cleanup |

**Current implementation status: NOT IMPLEMENTED.**
