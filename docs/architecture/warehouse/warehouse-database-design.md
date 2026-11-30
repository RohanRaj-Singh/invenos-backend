# Warehouse Database Design

**Status:** W1 implemented the company business-type column and profile registry. W3 implemented `warehouse_production_entries`; transfer and wholesale tables remain proposals for W4.

Implemented in W1:

- `companies.business_type` (`varchar(50)`, default `retail`, indexed).
- Existing companies resolve as Retail through the profile default.
- `config/business_types.php` and retail/warehouse capability profiles.

Not implemented: wholesale price, sales source, transfer/production tables, purchase cost allocation.

## 1. Existing tables to reuse

| Table | Scope | Owner | Reuse |
|---|---|---|---|
| `organizations` | Global | Organization | Parent administrative scope |
| `companies` | Organization | Company | One company = Warehouse business unit; add business type |
| `organization_user` | Organization | Organization | Parent membership/administration |
| `company_user` | Company | Company | Warehouse users, roles, overrides |
| `company_capabilities` | Company | Company | Warehouse capability overrides |
| `company_settings` | Company | Settings | Warehouse settings group; JSON values |
| `products` | Company (catalog organization link) | Products | Company-owned operational products |
| `product_templates` | Organization | Products | Shared catalog snapshot, not live stock |
| `product_categories` | Organization/company link | Products | Catalog taxonomy |
| `selling_units` | Product/company | Products | Add optional wholesale price |
| `company_product_stock` | Company | Inventory | Authoritative stock/valuation |
| `inventory_transactions` | Company | Inventory | Stock movement ledger; add transfer/production types only if approved |
| `contacts` | Company | Contacts | Warehouse suppliers/customers |
| `purchase_bills`, `purchase_bill_items` | Company | Purchasing | Supplier purchases |
| `sales`, `sale_items` | Company | Sales | Wholesale sales |
| `payments`, represented by `financial_transactions` | Company | Ledger | Existing payment/ledger path |
| `expenses` | Company | Expenses | Warehouse expenses |
| `returns`, `return_items` | Company | Returns | Returns and reversals |

### Existing ownership facts

- Products and contacts are **company-owned**, not shared live between companies.
- `products.company_id` is nullable for legacy rows; new products are stamped from the active company.
- Product SKU uniqueness is `(company_id, sku)`; two companies may use the same SKU.
- `product_templates` are organization-level snapshots. Importing/cloning a template creates a company-owned product.
- Sales, purchases, expenses, returns, financial transactions and inventory transactions are company-scoped.
- Product categories, expense categories and return reasons are organization-scoped (with some company ownership fields).
- `sales.invoice_number`, `purchase_bills.invoice_ref`, `expenses.expense_number`, `returns.return_number` and cash `event_key` are company-scoped by unique indexes.
- `financial_transactions.contact_id` is nullable; walk-in cash is possible.
- `company_products` is a legacy table with no runtime consumers; do not build Warehouse on it.

## 2. Proposed base changes

### 2.1 Company business type

Add to `companies`:

```text
business_type  varchar(50)  default 'retail'  index
```

Optional if a profile must differ from business type:

```text
capability_profile varchar(50) nullable
```

Recommendation: use `business_type` only and map it to a profile in `config/capabilities.php`. Do not add both unless a real requirement appears.

Existing rows backfill to `retail`. A change to an existing company with operational records must be restricted.

### 2.2 Wholesale price

Add to `selling_units`:

```text
wholesale_price decimal(14,4) nullable
```

Rules:

- Fallback to `sale_price` when null.
- Only use wholesale price when the company has `warehouse.wholesale` and the sale channel is wholesale.
- No price lists, customer tiers or quantity breaks in W1/W4.
- Preserve existing `sale_price` semantics for retail/POS.

### 2.3 Sales channel

Add `wholesale` to `sales.source` enum (or introduce a `channel` column if the team prefers not to change the legacy enum).

Recommended: additive enum change plus application validation:

```text
source: pos | clinic | manual | wholesale
```

Wholesale reporting must filter by the new source. Existing sales remain valid.

### 2.4 Warehouse settings

Do not add a new settings table. Add a `warehouse` group to the company settings defaults, stored in `company_settings.values`:

```text
warehouse:
  default_transfer_notes
  require_destination_product_mapping
  allow_partial_receipts
  require_receipt_confirmation
  default_production_cost_account
```

JSON remains configuration only; stock, quantities and valuation stay relational.

## 3. Proposed Warehouse tables

### 3.1 `warehouse_transfers`

```text
id
organization_id              FK organizations, restrict
source_company_id            FK companies, restrict
destination_company_id       FK companies, restrict
transfer_number              string(50)
status                       draft|dispatched|partially_received|received|cancelled|reversed
idempotency_key              string(100) nullable
notes                        text nullable
created_by                   FK users, nullOnDelete
dispatched_by                FK users, nullOnDelete
dispatched_at                timestamp nullable
received_by                  FK users, nullOnDelete
received_at                  timestamp nullable
cancelled_by                 FK users, nullOnDelete
cancelled_at                 timestamp nullable
reversal_of_id               FK warehouse_transfers nullable
created_at / updated_at
```

Constraints/indexes:

- `transfer_number` unique per source company: `(source_company_id, transfer_number)`.
- `idempotency_key` unique per source company when non-null.
- Source and destination must differ (application validation).
- Index `(source_company_id, status)`, `(destination_company_id, status)`, `(organization_id, created_at)`.
- No cascading deletion of historical transfers. Use status, not deletion.
- `organization_id` allows same-organization scoping and reporting. Cross-organization transfers require an explicit connection model; see open decisions.

### 3.2 `warehouse_transfer_items`

```text
id
transfer_id                  FK warehouse_transfers, cascadeOnDelete (draft only) or restrict
line_number                  unsigned integer
source_product_id            FK products, restrict
destination_product_id       FK products nullable, restrict
product_name                 string snapshot
base_unit_id                 string snapshot
quantity_expected            decimal(14,4)
quantity_dispatched          decimal(14,4)
quantity_received            decimal(14,4) default 0
quantity_damaged             decimal(14,4) default 0
quantity_short               decimal(14,4) default 0
unit_cost                    decimal(14,6) nullable snapshot
source_inventory_transaction_id      FK inventory_transactions nullable
destination_inventory_transaction_id FK inventory_transactions nullable
notes                        text nullable
created_at / updated_at
```

Constraints:

- Unique `(transfer_id, line_number)`.
- Index `(transfer_id)`, `(source_product_id)`, `(destination_product_id)`.
- `destination_product_id` is required before receipt when the destination has a product mapping; the mapping policy is an open decision.
- Quantities must be non-negative and `received + damaged + short <= expected`.
- `source_product_id` and `destination_product_id` must belong to their respective companies; enforce in the service, not only a database FK.

### 3.3 `warehouse_transfer_receipts`

```text
id
transfer_id                  FK warehouse_transfers, restrict
receipt_key                  string(100)  -- client idempotency key
received_by                  FK users, nullOnDelete
received_at                  timestamp
notes                        text nullable
created_at / updated_at
```

Constraints:

- Unique `(transfer_id, receipt_key)`.
- Index `(transfer_id, received_at)`.
- A receipt is append-only; corrections are new receipt/reversal records.

### 3.4 `warehouse_transfer_receipt_items`

```text
id
receipt_id                   FK warehouse_transfer_receipts, restrict
transfer_item_id             FK warehouse_transfer_items, restrict
quantity_received            decimal(14,4)
quantity_damaged             decimal(14,4) default 0
quantity_short               decimal(14,4) default 0
notes                        text nullable
created_at / updated_at
```

Constraints:

- Unique `(receipt_id, transfer_item_id)`.
- Server locks the transfer and lines and rejects over-receipt.
- Destination stock increases only by `quantity_received`; damaged/short quantities do not enter available stock.

### 3.5 `warehouse_production_entries` — implemented in W3

```text
id
company_id                   FK companies, restrict
entry_number                 string(50)
product_id                   FK products, restrict
production_date              date
quantity                     decimal(14,4) -- normalized stock quantity
entered_quantity             decimal(14,4) nullable
entered_unit_key             string(100) nullable
entered_unit_id              string(50) nullable
entered_unit_name            string(100) nullable
conversion_factor            decimal(14,6) nullable
stock_unit_id                string(50) nullable
base_cost                    decimal(14,2) default 0
packaging_cost               decimal(14,2) default 0
labour_cost                  decimal(14,2) default 0
other_cost                   decimal(14,2) default 0
total_cost                   decimal(14,2)
unit_cost                    decimal(14,6)
previous_stock_quantity      decimal(14,4) nullable
previous_average_cost        decimal(14,6) nullable
previous_uncosted_qty        decimal(14,4) nullable
status                       posted|reversed
inventory_transaction_id     FK inventory_transactions nullable
idempotency_key              string(100) nullable
created_by                   FK users, nullOnDelete
posted_at                    timestamp nullable
reversed_at                  timestamp nullable
reversed_by                  FK users, nullOnDelete
reverse_reason               text nullable
notes                        text nullable
created_at / updated_at
```

Constraints/indexes:

- Unique `(company_id, entry_number)` and `(company_id, idempotency_key)`.
- Index `(company_id, status)` and `(company_id, product_id, production_date)`.
- Quantity > 0; costs >= 0; total = sum of components; unit cost = total / quantity.
- `inventory_transaction_id` points to the Inventory receipt; never write stock directly.
- The previous-cost snapshot supports safe reversal; it is not a parallel costing layer.
- `inventory_transactions.type` adds `production` and `production-reversal`.
- No BOM, raw-material consumption, WIP, production stages or machine data.

Optional typed breakdown table if multiple “other” lines are required:

```text
warehouse_production_cost_lines
  id, production_entry_id, type(base|packaging|labour|other), label, amount
```

Not implemented. W3 uses the four fixed columns.

## 4. Purchase additional costs

Do not overload `purchase_bills.total_amount` with unreconciled amounts. Add:

### 4.1 `purchase_bill_costs`

```text
id
purchase_bill_id             FK purchase_bills, restrict
type                         freight|labour|packaging|other
label                        string
amount                       decimal(14,2)
allocation_method            value|quantity|equal
created_by                   FK users, nullOnDelete
created_at / updated_at
```

### 4.2 `purchase_bill_cost_allocations`

```text
id
purchase_bill_cost_id        FK purchase_bill_costs, restrict
purchase_bill_item_id        FK purchase_bill_items, restrict
amount                       decimal(14,2)
allocated_unit_cost_base     decimal(14,6)
created_at / updated_at
```

Rules:

- Allocate only after the bill items exist.
- Inventory cost is updated through an Inventory operation with the allocated cost, not by Purchasing writing product cost.
- If a cost is paid separately, it needs a separate ledger decision; do not double-post the same cash.
- If all costs are already embedded in item unit costs, do not add a second cost row.

This is a W2 accounting decision; see `warehouse-open-decisions.md`.

## 5. Notifications

Do not create a generic notification system. The incoming-stock badge can be derived from `warehouse_transfers` where `destination_company_id = active company` and status is `dispatched` or `partially_received`.

If per-user “seen/unseen” is required, add a narrow table later:

```text
warehouse_transfer_views
  id, transfer_id, user_id, seen_at
  unique(transfer_id, user_id)
```

Do not put notification state in transfer JSON.

## 6. Transfer scoping rules

- A transfer has **two company IDs**, not a single generic `company_id`.
- Source access: user must be an active member of the source company and have dispatch/view permission.
- Destination access: user must be an active member of the destination company and have receive/view permission.
- Organization membership remains required by the existing company access model.
- Do not rely on a single global company scope for transfer queries; use explicit source/destination scopes and service guards.
- Transfer history remains visible to authorized users even when a warehouse capability is disabled; route gating hides operational entry points, not historical records.

## 7. Migration strategy

- Additive migrations only.
- Name module migrations with `warehouse_` prefix.
- Backfill `companies.business_type` to `retail`.
- Add `sales.source` value only after confirming production DB enum behavior and backup strategy.
- Add new tables before enabling capabilities.
- Backfill destination product mappings only if a safe matching rule is approved.
- No table deletion or historical rewrite.

## 8. Explicitly not designed

- Generic orders, carts, marketplaces or plugin tables.
- EAV product attributes.
- Warehouse locations as a WMS.
- Raw-material/BOM/WIP/manufacturing tables.
- Transfer settlement or price lists.
