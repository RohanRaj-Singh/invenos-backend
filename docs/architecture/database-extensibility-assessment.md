# Database Extensibility Assessment

**Baseline:** `405b960`  
**Scope:** Existing schema and recommended boundaries for future modules.

## 1. Current structure

- 83 migrations.
- Relational core for contacts, products, sales, sale items, purchase bills/items, inventory transactions, financial transactions, returns/items, expenses, commissions, company stock and memberships.
- Company/organization ownership columns and global scopes are established.
- JSON columns exist for configuration and flexible membership data:
  - `contacts.roles`
  - `settings.values`
  - `company_settings.values`
  - `organizations.settings`
  - `company_user.permission_overrides`
  - backup/restore metadata.
- `company_product_stock` is the authoritative per-company stock/cost/status table; product stock fields are compatibility mirrors.
- Soft deletes and lifecycle reasons are used on operational records.
- Financial cash rows use `event_key` idempotency and compensating reversals.

## 2. What should stay relational

Keep these as proper tables/columns, not metadata JSON:

- Sales, sale items, invoice numbers, totals, discounts, payment status.
- Purchase bills/items, receiving quantities and costs.
- Inventory transactions and company stock quantities/costs.
- Financial transactions, cash direction, source type/id, event keys.
- Returns/items, status, refund and credit amounts.
- Payments and party balances.
- Product identity, category, base unit, selling units, packaging relationships.
- Company/organization membership and permissions.
- Commission calculations, entries, adjustments and settlement state.
- Warehouse transfer/production headers and lines when introduced.

These are transactional facts that require relational constraints, indexes, aggregation and historical integrity.

## 3. Appropriate JSON/metadata use

JSON is appropriate for:

- Company/organization configuration and UI preferences.
- Module-specific settings with low query needs.
- Permission overrides on membership.
- Backup metadata.
- Extension-specific product attributes only if they are descriptive, not the source of stock or price truth.

JSON is not appropriate for:

- Stock quantity or valuation.
- Sale/purchase line quantities or prices.
- Payment amounts/status.
- Transfer/production state.
- Anything requiring joins, constraints, or historical reconciliation.

## 4. Recommended metadata contract

If extension metadata is added:

- Store under an explicit `metadata` JSON column on the owning table, or an extension-owned `*_metadata` table.
- Include a `schema_version`.
- Validate against a typed schema on write.
- Document allowed keys and defaults.
- Do not allow arbitrary keys from the browser.
- Do not use metadata for fields needed by core reports or accounting.
- Do not create a generic EAV table unless a concrete cross-entity query requirement is proven.

## 5. Ownership and tenancy

Every extension table should include:

- `company_id` for operational records.
- `organization_id` where the record belongs to shared catalog/configuration.
- Foreign keys with deliberate delete behavior.
- Indexes on company/organization plus natural lookup fields.
- Historical snapshots for amounts, costs and employee identity.
- Soft delete/archive where history must remain visible.

Do not rely on a global scope alone for tenant isolation; validate resource ownership at the service/controller boundary.

## 6. Immutable snapshots

Snapshot, rather than re-derive:

- Sale item cost and product name.
- Purchase item cost and unit metadata.
- Inventory movement unit cost.
- Commission rule/rate/base at calculation time.
- Transfer/production cost components.
- Employee identity/name for finalized financial records.

## 7. Extension tables for Warehouse

Potential tables, not implemented:

- `warehouse_locations`
- `stock_transfers` / `stock_transfer_items`
- `stock_transfer_receipts`
- `production_entries` / `production_entry_components`
- `additional_costs` / allocation lines if landed cost is needed

They should reference core product/company IDs and use Inventory operations to move stock. They must not add warehouse-only columns to `sales`, `purchase_bills` or `inventory_transactions` unless the field is genuinely shared by all inventory.

## 8. Migration strategy

- Keep migrations additive.
- Never rewrite applied migrations.
- Use module tagging/naming (`warehouse_*`, `manufacturing_*`) and a module manifest for deploy/rollback coordination.
- Provide backfill scripts separate from schema migrations.
- Preserve historical data when a module is disabled.
- Add indexes based on actual query access patterns, not speculative columns.

## 9. Current schema risks

- `products` still carries compatibility stock/cost fields while `company_product_stock` is authoritative; future code must not write both independently.
- Some JSON settings are unversioned.
- Reports query physical tables directly, increasing migration coupling.
- Historical employee identity is not snapshotted in all domains.
- Clinic tables remain dormant by design and require a future extraction strategy.

See `remediation-roadmap.md` for staged changes.
