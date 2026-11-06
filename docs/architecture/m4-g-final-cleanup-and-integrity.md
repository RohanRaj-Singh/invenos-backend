# Invenos M4-G — Final Cleanup, Commands and Integrity

**Status:** Implemented  
**Scope:** Legacy SKU cleanup, audit organization backfill, command company context, isolation integrity checks, and final regression run.

---

## 1. Product SKU Cleanup

Migration:

`2026_11_04_000004_resolve_product_sku_duplicates_and_add_unique.php`

- Groups products by `(organization_id, sku)`.
- Keeps the lowest product id in each duplicate group.
- Renames later duplicates with a bounded `-dup-{id}` suffix.
- Adds `products_organization_sku_unique`.

Applied to the development database. Verified:

- Duplicate organization SKUs: `0`.
- Unique index present on `(organization_id, sku)`.

Tests:

- Same SKU across organizations is allowed.
- Same SKU within one organization is rejected.

---

## 2. Audit Organization Backfill

Command:

```text
php artisan audit:backfill-organization [--dry-run]
```

It infers `organization_id` from:

- The auditable model's `organization_id`.
- The auditable model's `company_id` → company organization.
- `Organization` / `Company` auditable types directly.

For operational audit rows whose record was permanently deleted, it falls back to the
default organization (`DEFAULT`, then first organization), matching the M4-A legacy
ownership backfill policy.

Development run:

```text
Backfilled: 69
Fallback (deleted operational record): 58
Unresolved (platform/global): 4
```

The four unresolved rows are platform backup audit entries and intentionally have no
company organization.

---

## 3. Command Company Context

### Cash backfill

```text
php artisan cash:backfill --company={id} [--execute] [--adjust-balances]
```

- `--execute` now requires `--company=`.
- The command sets `CompanyContext` before reading or writing, so `Sale`, `Expense`,
  `FinancialTransaction`, and `Contact` operations are company-scoped and new ledger
  rows receive `company_id`.

### Party reconciliation

```text
php artisan parties:reconcile --company={id}
```

Sets `CompanyContext` when a company is supplied. Without it, the command remains a
global diagnostic.

### Stock reconciliation

`stock:reconcile --company={id}` already runs against company stock and company-scoped
inventory ledger rows.

### Reset

`invenos:reset-data` remains intentionally global; it resets or deletes all business
data and resets `company_product_stock` when products are kept.

---

## 4. Isolation Integrity Check

Command:

```text
php artisan invenos:isolation-check [--company={id}]
```

Checks:

- Null `company_id` on operational roots and ledgers.
- Null `organization_id` on shared catalog/reference tables.
- Cross-company customer, supplier, contact, return, consultation, and prescription links.
- Company stock rows whose product organization differs from the company organization.
- Duplicate company stock rows.
- Duplicate organization SKUs.
- Legacy audit rows without organization ownership (warning, not hard failure).

Development result:

```text
Isolation check passed.
audit rows without organization_id: 4 (warn)
```

---

## 5. Tests

Added:

- `ProductSkuScopeTest`
- `AuditOrganizationBackfillTest`
- `IsolationCheckCommandTest`

### Full suite

```text
335 passed / 13 failed
```

The 13 failures are the same pre-existing failures tracked since M4-A:

- Architecture directory test.
- Branding x2.
- Dashboard report shape.
- Database sale cascade.
- Example route.
- Profile x5.
- Reports inventory shape.
- Sales insufficient-stock expectation.

---

## 6. M4 Completion Statement

M4-A through M4-G are implemented for operational company isolation:

- Ownership schema and backfill.
- Read and write scoping.
- Record/artifact access hardening.
- Company stock/cost isolation.
- Frontend company switching/state reset.
- Scoped uniques, command context, audit backfill, and integrity checks.

Known compatibility choices:

- `products.stock_quantity` and related cost fields remain a synchronized mirror; the
  operational stock source of truth is `company_product_stock`.
- Four platform backup audit rows intentionally remain without organization ownership.
- The 13 pre-existing test failures remain outside this milestone.
