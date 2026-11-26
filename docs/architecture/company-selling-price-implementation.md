# Invenos — Company Selling Prices Implementation

**Status:** Implemented (Phase 2)  
**Date:** 2026-11-10  
**Scope:** Company-specific selling price overrides, effective POS pricing, and server-side sale price enforcement.

---

## 1. Audit Findings

The existing implementation stored organization selling prices on:

```text
selling_units.sale_price
```

POS read `sale_price` directly, but sale creation trusted the client-submitted `unit_price`, `total`, and `discount_pct` values. Sale creation did validate the selling unit conversion factor, but not the monetary price. Manual inline POS price editing was available to anyone with `sales.create`.

Company-specific prices did not exist before this milestone.

## 2. Schema

`company_selling_unit_prices` stores optional overrides:

| Column | Purpose |
| --- | --- |
| `company_id` | Owning company |
| `selling_unit_id` | Organization selling unit |
| `price` | Company-specific price |
| `created_by`, `updated_by` | Optional actors |
| timestamps | Audit fields |

A unique `(company_id, selling_unit_id)` constraint prevents duplicate overrides. No overrides are backfilled; absence means the organization default remains effective.

## 3. Effective Price Resolution

`CompanySellingPriceService` implements:

```text
If a company override exists:
    effective price = override
Else:
    effective price = organization selling unit price
```

It also exposes the organization default, override value, price source (`organization_default` or `company_override`), and override status.

Prices are resolved server-side in batch for POS product listings, inventory listings, clinic product listings, and product details. No per-selling-unit request loop is required.

## 4. Authorization

- Managing company price overrides uses the existing `products.edit` company permission.
- Organization catalog definitions and default prices remain governed by `organization.catalog.manage`.
- Company pricing does not grant catalog mutation.
- Organization administration does not automatically grant company operational pricing.
- Platform administration does not bypass company membership or company pricing authorization.

Routes:

```text
PUT    /inventory/product/{id}/selling-prices
DELETE /inventory/product/{id}/selling-prices/{sellingUnit}
```

## 5. Company Pricing UI

The existing company product detail page now includes a **Company Selling Prices** card. For each selling unit it shows:

- Organization default price.
- Effective company price.
- Price source.
- Whether an override exists.
- An input and Save action for authorized users.
- A confirmed **Use default** action that removes the override.

Organization catalog pages remain organization-owned and do not show company overrides.

## 6. POS Integration

POS product payloads now return effective prices in `sale_price`, with additional metadata:

- `organization_sale_price`
- `company_override_price`
- `effective_sale_price`
- `price_source`
- `has_company_override`

Company switching reloads products and prices for the active company. Company A overrides never appear in Company B.

## 7. Server-Side Sale Enforcement

`SaleService` now:

1. Loads the product and validates archived/availability state.
2. Resolves the selected selling unit, or the default selling unit.
3. Resolves the effective company price.
4. Validates the selling unit belongs to the product.
5. Rejects a client price that does not match the authoritative price.
6. Computes line totals, item discounts, subtotal, and grand total server-side.
7. Persists only the authoritative unit price and computed total.

Client-submitted `total` is never used as the authoritative line total.

### Price changes while POS is open

If the effective price changed after the POS page loaded, the server rejects the sale with a clear price-changed error instead of silently accepting a stale or manipulated price.

### Custom measurement units

POS custom measurements send `custom_unit_id` (for example `__custom_gram`). The server derives the base-unit factor from `ProductUnitService` and derives the unit price from the default selling unit’s effective price per base unit. Client-submitted base-unit quantities are not trusted for pricing.

## 8. Manual Price Override Policy

The existing inline POS price editor is retained, but now requires `products.edit`. Cashiers no longer receive an editable price field. Authorized users send `manual_price_override: true`; the server verifies the permission again.

Manual overrides remain line-level sale values. They do not create or modify company price overrides. Existing item and sale discounts remain available under the existing sale workflow.

## 9. Historical Snapshots and Returns

Sale items continue to store:

- Product and selling-unit identifiers.
- Product/unit snapshots.
- Charged unit price.
- Quantity and base quantity.
- Discount percentage and computed total.
- Cost snapshot.

Changing a company override or organization default never recalculates existing sale items. Returns continue reading stored sale items.

## 10. Inventory and Purchase Cost Independence

Company selling prices do not affect:

- Stock quantities.
- Average cost.
- Last purchase cost.
- Inventory movements.
- Purchase records or purchase returns.
- Stock valuation.

Changing inventory costs does not change selling-price overrides.

## 11. Tests

`tests/Feature/Company/CompanySellingPriceTest.php` covers:

- Organization fallback and company override resolution.
- Override update/removal and uniqueness.
- Company isolation and cross-organization rejection.
- Product-detail and pricing route authorization.
- POS effective-price payloads across companies.
- Authoritative sale pricing and client-total tampering.
- Manual override permission enforcement.
- Historical sale snapshots and inventory cost independence.

## 12. Known Limitations

- Company price history is not retained beyond the current override row and timestamps.
- Company-specific pricing is per selling unit; it does not create a separate company-owned catalog.
- Manual line-price overrides are restricted to `products.edit`; this is narrower than the previous cashier-accessible editor by design.
- Prices are rounded to the existing UI’s practical precision; custom unit derived prices can carry four decimal places.
- No company price override records are created until an authorized user explicitly sets one.
