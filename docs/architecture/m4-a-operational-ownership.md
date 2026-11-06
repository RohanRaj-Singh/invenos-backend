# Invenos M4-A — Operational Ownership and Migrations

**Status:** Implemented  
**Scope:** Additive ownership columns, organization-scoped catalog references, company stock balance table, default backfill, model relationships, and schema/backfill tests.  
**Not implemented in M4-A:** company-scoped reads, company-scoped writes, IDOR protection, report isolation, unique-index replacement, and inventory read/write refactor.

---

## 1. Migrations

- `2026_11_04_000001_add_operational_ownership_columns.php`
- `2026_11_04_000002_backfill_operational_ownership.php`

Both were applied to the development database.

### Added organization ownership

| Table | Column |
| --- | --- |
| `products` | `organization_id` |
| `product_categories` | `organization_id` |
| `expense_categories` | `organization_id` |
| `return_reasons` | `organization_id` |

### Added company ownership

| Table | Column |
| --- | --- |
| `contacts` | `company_id` |
| `sales` | `company_id` |
| `purchase_bills` | `company_id` |
| `expenses` | `company_id` |
| `returns` | `company_id` |
| `financial_transactions` | `company_id` |
| `inventory_transactions` | `company_id` |
| `consultations` | `company_id` |
| `prescriptions` | `company_id` |

All columns are nullable during M4-A. They are backfilled but not yet enforced as non-null.

### Company stock balance table

`company_product_stock`:

- `company_id`
- `product_id`
- `stock_quantity` decimal(12,2)
- `uncosted_qty` decimal(14,4)
- `average_cost` decimal(14,6), nullable
- `last_purchase_cost` decimal(14,6), nullable
- `status` enum (`in-stock`, `low-stock`, `out-of-stock`)
- timestamps
- unique `(company_id, product_id)`
- index `(company_id, status)`

### Indexes

Added company/organization indexes for operational filtering, including:

- products `(organization_id, status)`
- sales `(company_id, date)`, `(company_id, customer_id)`, `(company_id, invoice_number)`
- purchase bills `(company_id, date)`, `(company_id, supplier_id)`, `(company_id, invoice_ref)`
- expenses `(company_id, date)`, `(company_id, expense_number)`
- returns `(company_id, return_date)`, `(company_id, type)`, `(company_id, return_number)`
- financial transactions `(company_id, date)`, `(company_id, contact_id)`, `(company_id, event_key)`
- inventory transactions `(company_id, date)`, `(company_id, product_id)`
- consultations `(company_id, visit_date)`
- prescriptions `(company_id, date)`

The **global unique indexes were intentionally left in place** for M4-A. Company-scoped unique replacement belongs to M4-C after writes begin setting company_id.

---

## 2. Backfill

`OperationalOwnershipBackfill`:

1. Resolves the default organization (`DEFAULT`) or the first organization.
2. Resolves the `MAIN` company under that organization or the first company.
3. Assigns null product/category/reason/expense-category organization ownership to the default organization.
4. Assigns null company ownership on operational roots to the default company.
5. Creates/updates one `company_product_stock` row per product for the default company, copying:
   - stock quantity
   - uncosted quantity
   - average cost
   - last purchase cost
   - stock status

The backfill is idempotent for the stock table via `upsert` on `(company_id, product_id)` and only updates null ownership columns.

### Development result

- Products with null organization: **0**
- Sales with null company: **0**
- Financial transactions with null company: **0**
- Inventory transactions with null company: **0**
- Company stock rows: **1,137** for 1,137 products
- Contacts/purchases/returns are currently empty in the live snapshot.

---

## 3. Models

Ownership relationships added:

- `Product::organization()`, `Product::companyStock()`
- `Category::organization()`
- `ExpenseCategory::organization()`
- `ReturnReason::organization()`
- `Contact::company()`
- `Sale::company()`
- `PurchaseBill::company()`
- `Expense::company()`
- `ReturnModel::company()`
- `FinancialTransaction::company()`
- `InventoryTransaction::company()`
- `Consultation::company()`
- `Prescription::company()`
- `CompanyProductStock` model with `company()` and `product()`
- `Company` relations for product stocks, contacts, sales, purchase bills, expenses, returns, financial transactions, inventory transactions, consultations, prescriptions
- `Organization` relations for products, product categories, expense categories, return reasons

Ownership fields were added to model `$fillable` where applicable.

---

## 4. What M4-A Does Not Do

M4-A is schema/backfill only. It deliberately does **not**:

- Filter operational reads by company.
- Set company_id on new operational writes.
- Validate cross-company relationships.
- Replace global unique indexes.
- Move inventory reads/writes to `company_product_stock`.
- Protect show/print/PDF/download record IDs.
- Scope reports, dashboards, exports, or commands.
- Make ownership columns non-null.
- Remove legacy product stock/cost columns.

Those belong to M4-B through M4-G.

---

## 5. Tests

Added:

- `tests/Feature/Foundation/OperationalOwnershipSchemaTest.php`
- `tests/Feature/Foundation/OperationalOwnershipBackfillTest.php`

Verified:

- Ownership columns exist.
- `company_product_stock` exists with required columns.
- Organization/company relationships resolve.
- Backfill assigns default ownership.
- Backfill creates the company stock row with product stock data.

Full suite after M4-A:

```text
310 passed, 13 failed
```

The 13 failures remain the same known pre-existing categories. No new failures were introduced.

---

## 6. Next Milestone

**M4-B — Read/query isolation.** Introduce explicit company-scoped query helpers and apply company filters to operational lists, detail/show, dashboards, reports, exports, and APIs. Do not rely on blanket global scopes in M4-B.
