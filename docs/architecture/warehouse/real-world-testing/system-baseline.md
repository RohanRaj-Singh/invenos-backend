# Warehouse Real-World Testing — System Baseline

> **Historical note:** Current simulation status is in `../business-simulations/`. The later P0 remediation blocks unsafe purchase deletion and updates the baseline.

**Date:** 2026-11-27  
**Branch:** `variation/clothing-erp`  
**HEAD:** `2f276ab2611a55e43220b4fbc64ec0ba4e0003e9`  
**Commit:** none created for this audit

## Working tree

The working tree contains uncommitted W1–W3, unit-awareness, navigation, commission, platform, and frontend changes. This audit did not reset, clean, stash, or commit them. Scenario tests and documentation are additive.

## Implemented and exercised

| Area | State | Evidence |
|---|---|---|
| Warehouse company/capabilities | Implemented | `WarehouseOperationsTest`, capability routes |
| Warehouse dashboard | Implemented | dashboard test, code |
| Product creation/editing | Implemented | `ProductsTest`, product pages |
| Product units and selling packs | Implemented | `ProductUnitConfigurationTest`, `CostingTest`, unit tests |
| Production entries | Implemented | `ProductionTest` 20 tests |
| Production unit normalization | Implemented | `ProductionTest` alternate/measurement units |
| Production reversal | Implemented with conservative guard | reversal tests |
| Purchasing/immediate receiving | Implemented | `PurchasesTest`, `WarehouseOperationsTest` |
| Sales/POS | Implemented | `SalesTest`, `CostingTest`, simulation |
| Returns | Implemented | `ReturnServiceTest`, `SaleReturnTest`, `PurchaseReturnTest` |
| Payments/ledger | Implemented | `PaymentsTest`, `PaymentIntegrityTest` |
| Stock adjustments | Implemented | Warehouse and Inventory tests |
| Unit-aware adjustments | Implemented in Warehouse path | unit tests |
| Reports | Implemented, some legacy tests fail | `ReportsTest`, `FinancialReportsTest` |
| Audit/lifecycle | Implemented | lifecycle tests |
| Company isolation | Implemented and tested | M4 isolation tests, Warehouse tests |

## Partial or missing

- Production entry is not exposed from product management; no production tab or product-level action.
- `product_type` is a two-value dead enum (`simple`, `composite`); no purchased/manufactured classification and the HTTP API cannot change it.
- No company setting for production purchase-price automation.
- No automatic `default_purchase_cost` update from production.
- No production price-change audit trail.
- No BOM, raw-material consumption, WIP, stages, machines, scheduling, MRP, or lot/batch identity.
- No staged/partial purchase receiving. Purchasing posts stock immediately.
- No wholesale-specific pricing or transfer workflow.
- Retail quick-adjust (`/inventory/adjust`) remains base-unit-only and has no idempotency key.
- No browser-level E2E suite was executed. UI findings below are code/component inspection, not visually verified browser simulation.
- No concurrent-write stress test was executed.

## Known test baseline

Last full suite:

```text
635 passed
8 failed
3635 assertions
```

The eight failures are the previously documented baseline:

1. Branding HTTP update endpoint.
2. Branding requires name.
3. Dashboard inventory report shape (`low_stock`).
4. Database sale cascade expectation.
5. Example route authentication redirect.
6. Profile account deletion.
7. Reports inventory shape (`total_products`).
8. Sales insufficient-stock expectation.

The new simulation suite adds 8 passing observation tests. No new failing test was introduced. The existing “insufficient stock rejected” failure is not merely a test problem: the simulation confirms a real negative-stock outcome.

## Test environment

- Laravel 13.22.0.
- Test database with `RefreshDatabase`.
- Scenario companies are isolated through `CompanyTestCase`.
- Service-level and HTTP/Inertia assertions were used.
- No test data was written to the production database.

## Architectural dependencies

- Inventory owns stock balances, movements, and valuation.
- Purchasing and Sales call Inventory; they do not write stock directly.
- Production calls `InventoryOperations::receiveProduction()` / `reverseProduction()`.
- Product units are resolved from `products.base_unit_id`, `selling_units`, and `ProductUnitService`.
- Settings are company JSON values through `CompanySettingService`.
- Company scoping uses active company context and `BelongsToCompany`.
