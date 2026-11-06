# Invenos M4-C — Operational Write and Relationship Isolation

**Status:** Implemented  
**Scope:** Company/organization validation on create, update, delete, and cross-record references; company-scoped numbering and unique indexes.  
**Not implemented in M4-C:** full IDOR hardening for every print/download artifact (M4-D), company stock read/write refactor (M4-E), frontend stale-data prevention (M4-F), and command context/integrity cleanup (M4-G).

---

## 1. Objective

M4-B made operational reads company-scoped. M4-C makes writes obey the same boundary:

- A company cannot create or mutate a record using another company's contact, sale, purchase, return, payment, expense category, product, or original line item.
- Update/delete paths resolve records through the active company scope.
- Invoice, return, expense, and ledger event identifiers are unique per company rather than installation-wide.

---

## 2. Write Validation

### Central guard

`App\Domains\Company\Services\CompanyGuard` provides company-scoped lookups:

- `contact()`
- `product()` — includes archived products where the workflow allows them
- `category()` / `expenseCategory()`
- `returnReason()`
- `sale()` / `purchase()`
- `saleItem()` / `purchaseItem()` — validates through the parent document

The guard uses the existing model scopes, so a foreign key from another company resolves as **404** rather than being accepted.

### Sales

`SaleService::create()`:

- Customer is loaded through the company-scoped `Contact` query.
- Products are loaded through the organization-scoped `Product` query (including archived-product checks).
- A supplied `selling_unit_id` must belong to the product being sold; otherwise the request fails validation.

### Purchases

`PurchaseService::create()`:

- Supplier is loaded through the company-scoped `Contact` query and must have the supplier role.
- Products are loaded through the organization-scoped `Product` query.

### Payments

`PaymentService`:

- Customer payments resolve the `Sale` through the company scope.
- Supplier payments resolve the `PurchaseBill` through the company scope.
- Linked contacts come from the scoped document.

### Returns

`ReturnService::validate()` now checks:

- Reference document (`Sale` or `PurchaseBill`) belongs to the active company.
- Contact belongs to the active company.
- Return reason belongs to the active organization.
- Product belongs to the active organization.
- Original line item belongs to the referenced document and company.
- Product on the return line matches the original line.

`findOriginalItem()` no longer reads `SaleItem` / `PurchaseBillItem` globally; it resolves through the parent document. `applyStock()` also resolves sale items through the company-scoped sale relation.

Return numbers are generated per company, and the return number unique index is company-scoped.

### Expenses

`ExpenseController` validates the selected `ExpenseCategory` through the organization scope before create or update.

### Inventory

Inventory adjustments load the product through the organization scope, so another organization's product id returns 404.

### Products

`ProductService` validates `category_id` through the organization-scoped `Category` query on create and update.

Product SKU generation and collision checks already run through the organization-scoped `Product` query.

### Updates and deletes

Existing model scopes now cover the write paths:

- `ContactService` update/delete/restore.
- `Expense` update.
- `ProductService` update/delete/restore.
- `SaleService` delete/restore.
- `PurchaseService` delete/restore.
- `ReturnService` complete/cancel/reverse/get.
- `PaymentController` destroy.

A cross-company id resolves as 404 before mutation.

---

## 3. Scoped Unique Indexes

Migration:

`2026_11_04_000003_scope_operational_uniques.php`

Replaced or added:

| Table | Unique key |
| --- | --- |
| `sales` | `(company_id, invoice_number)` |
| `purchase_bills` | `(company_id, invoice_ref)` |
| `expenses` | `(company_id, expense_number)` |
| `returns` | `(company_id, return_number)` |
| `financial_transactions` | `(company_id, event_key)` |
| `product_categories` | `(organization_id, name)` |
| `expense_categories` | `(organization_id, name)` |
| `return_reasons` | `(organization_id, type, code)` |

### Product SKU

A `(organization_id, sku)` index was intentionally **not** added in this migration. The development database contains one legacy duplicate SKU inside the default organization, so the index would fail on an existing installation. Product SKU collision checks remain organization-scoped in `ProductController` / `ProductService`. Data cleanup and the final unique index are tracked under M4-G.

### Request validation

Form-request uniqueness checks now use the active company:

- `CreateSaleRequest`
- `CreateSaleReturnRequest`
- `CreatePurchaseRequest`

This prevents one company's invoice from blocking another company's invoice while preserving same-company uniqueness.

---

## 4. Tests

Added `tests/Feature/Company/OperationalWriteIsolationTest.php`:

1. Cross-company sale customer is rejected.
2. Cross-company purchase supplier is rejected.
3. Cross-company payment is rejected.
4. Cross-company return reference/item is rejected.
5. Cross-company expense category and inventory product are rejected.
6. Cross-company update/delete paths return 404.
7. Operational uniques are scoped to company/organization.
8. Same-company duplicate invoice is still rejected.

### Full suite

```
324 passed / 13 failed
```

The 13 failures are the same pre-existing failures recorded through M4-A/M4-B.

---

## 5. Remaining Work

| Phase | Remaining work |
| --- | --- |
| M4-D | Complete IDOR hardening for report artifacts, print/download endpoints, recycle bin, and platform utilities |
| M4-E | Move inventory balance/cost reads and writes to `company_product_stock` |
| M4-F | Frontend company context and stale-data prevention on company switch |
| M4-G | Resolve legacy product SKU duplicates, add the final product unique index, add command company context, run integrity checks and final isolation regression |
