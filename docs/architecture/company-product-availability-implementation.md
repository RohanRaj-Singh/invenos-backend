# Invenos — Company Product Availability Implementation

**Status:** Implemented (Phase 1)  
**Date:** 2026-11-10  
**Scope:** Company product availability only. Company-specific pricing is explicitly out of scope.

---

## 1. Ownership Model

The implemented layering is:

```text
Organization catalog
  products, selling_units, product_packaging
        ↓
Company availability
  company_products
        ↓
Company inventory
  company_product_stock, inventory_transactions
        ↓
Company transactions
  sales, purchases, returns with price snapshots
```

The organization catalog remains shared. Availability controls what a company can use for **new** operational transactions. It does not control stock, cost, or historical visibility.

## 2. Schema

`company_products` stores one row per company/product pair:

| Column | Purpose |
| --- | --- |
| `company_id`, `product_id` | Association; unique together |
| `is_active` | Availability for new sales, purchases, and clinic selection |
| `activated_at`, `deactivated_at` | Lifecycle timestamps |
| `created_by`, `updated_by` | Optional actors |
| timestamps | Standard audit fields |

There are indexes for company/availability filtering and product lookup. Foreign keys cascade when a company or product is deleted.

## 3. Provisioning and Backfill

`CompanyProductProvisioningService` owns association creation:

- `provisionCompany()` associates all non-archived products from the company's organization.
- `provisionProduct()` associates a new product with every non-deleted company in its organization.
- `backfillAll()` walks companies in chunks and is safe to re-run.

Associations are created with `insertOrIgnore`, so a repeat run never reactivates a product that a company deliberately deactivated. No stock rows or inventory movements are created.

Existing companies are backfilled by `2026_11_10_000002_backfill_company_products`. The same operation can be re-run with:

```bash
php artisan company-products:backfill
```

New products are provisioned from the `Product` creation hook, which calls the same service. New companies are provisioned inside the company-creation transaction.

## 4. Availability Operations

`CompanyProductAvailabilityService` provides:

- `isActive()`
- `statusFor()`
- `setActive()` for activate/deactivate/reactivate
- `applyAvailabilityScope()` for operational queries
- `join()` / `whereAvailability()` for inventory list payloads

Activation and deactivation only change the association. They do not modify stock, costs, inventory movements, sales, purchases, returns, or organization product definitions. Missing associations are created only through authorized activation/deactivation or provisioning.

## 5. Authorization

Company availability uses the existing company permissions:

| Action | Protection |
| --- | --- |
| View inventory and product details | `inventory.view` / `products.view` |
| Activate or deactivate for a company | `products.edit` |
| Organization catalog definition and default prices | Existing organization catalog permission |

The availability route is inside `company.required`, so company context and membership are validated. Product organization ownership is checked before the association is changed.

## 6. Operational Filtering

- POS product search uses active company products only.
- New purchase product search uses active company products only.
- Clinic new-visit product search uses active company products only.
- Sale and purchase services reject inactive products even if a crafted request bypasses the picker.
- Barcode and SKU lookup use the same active-only product query.

Historical sales, purchases, returns, inventory movements, reports, and product history are **not** filtered by availability.

## 7. Inventory Behavior

The inventory list defaults to active availability and includes `availability=inactive` and `availability=all` filters. Inactive products with stock remain visible in the default view; inactive products with zero stock remain reachable through the inactive/all filters. Inactive products show their stock and transaction history.

The product detail page shows company availability, explains the impact, and provides an activate/deactivate action with confirmation. Existing stock and history are preserved.

## 8. Archive vs. Company Deactivation

| Organization archive | Company deactivation |
| --- | --- |
| Removes the definition from normal catalog use | Keeps the definition active in the catalog |
| Affects all companies | Affects only one company |
| Existing history remains | Existing stock and history remain |
| Unarchive restores catalog use | Reactivate restores that company's use |

Company deactivation never archives the organization product.

## 9. Pricing

Organization default selling prices are unchanged. No company-specific price table, override API, UI, or sale recalculation was added. Any future company pricing work must be planned separately.

## 10. Tests

`tests/Feature/Company/CompanyProductAvailabilityTest.php` covers:

- Company provisioning excludes archived and cross-organization products.
- Idempotent provisioning.
- New product provisioning to all eligible companies.
- Company-scoped activation/deactivation.
- Stock and movement preservation.
- Inactive product exclusion from pickers and crafted sales.
- Inventory inactive/all visibility and status.
- Permission enforcement and cross-company isolation.
- Company creation provisioning.

## 11. Known Limitations

- Availability applies to new operational selection only.
- Company-specific pricing remains future work.
- Existing installations should run the backfill migration and may re-run `company-products:backfill` after deployment if associations are missing.
- The organization product remains read-only in company operational screens unless the user has organization catalog permission.
