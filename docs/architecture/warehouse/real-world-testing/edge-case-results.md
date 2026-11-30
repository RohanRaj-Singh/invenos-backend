# Warehouse Edge-Case Results

## P0-1 — Insufficient stock sale produces negative stock

**Scenario:** Current stock 3 pieces; sell 10 pieces.

**Actual:** Sale succeeds. Final stock is `-7` and a sale movement of `-10` is recorded.

**Reproduction:** `tests/Feature/Warehouse/RealWorldSimulationTest.php::test_wh020_insufficient_stock_sale_currently_produces_negative_stock`.

**Evidence:**

```text
CompanyProductStock.stock_quantity = -7
Sale.grand_total = 1500
InventoryTransaction quantity = -10
```

**Why it happens:** The product model has a default `allow_negative_stock` value of `true`; the stock guard in `InventoryService::applyMovement()` uses the product raw value before the company setting and therefore permits the movement. The existing `SalesTest::test_insufficient_stock_rejected` failure is the same defect.

**Impact:** Negative balances can flow into reports, valuation, future sales, and production reversal checks. This is a critical inventory-integrity defect, not just a failing test.

**Recommended fix (not implemented):** Enforce the company's negative-stock policy before the product fallback, or remove the permissive product default unless explicitly overridden. Add a regression test at the SaleService and HTTP boundaries. Do not fix by hiding the test.

## P1-1 — Zero-cost production is accepted

**Scenario:** Produce 5 pieces with all four production cost components set to zero.

**Actual:** The production entry is posted with `unit_cost = 0`, stock becomes 5, and average cost becomes zero.

**Reproduction:** `RealWorldSimulationTest::test_wh028_zero_cost_production_is_currently_accepted`.

**Why it happens:** `ProductionService::create()` validates that cost components are non-negative, but does not reject a total production cost of zero. `InventoryService` then receives zero as the unit cost.

**Impact:** Finished stock can be valued at zero, making later COGS/profit and purchase-price automation unreliable.

**Recommended fix (not implemented):** Decide the business rule. Reject a zero total production cost, require an explicit “zero-cost” override, or flag the receipt as uncosted instead of valuing it at zero. Add tests for zero, negative, missing, and invalid-decimal costs.

## P1-2 — Purchase-price automation is absent

**Scenario:** Produce 100 pieces at a calculated cost of 250 per stock unit with a company-level automation setting expected to be enabled.

**Actual:** No `production` settings group exists and no price update occurs. `default_purchase_cost` remains unchanged.

**Evidence:** `RealWorldSimulationTest::test_wh032_purchase_price_automation_is_not_implemented`; `SettingService::defaults()` has no production group; no listener exists for `ProductionPosted`.

**Impact:** A production-oriented company cannot use the requested automatic purchase-price policy. The current state is safe from accidental overwrite but functionally incomplete.

**Recommended fix (not implemented):** Add a company-scoped boolean with a default of false, update price only after a successful production commit, use the normalized stock-unit cost, and never roll back a newer price on reversal. This is a feature milestone, not part of this audit.

## P1-3 — Opening stock is not valued

**Scenario:** Create a product with opening stock.

**Actual:** Quantity and inventory movement exist, but `average_cost`/`uncosted_qty` are not set by `recordOpeningStock`; `CostingTest` demonstrates the uncosted behavior.

**Impact:** Opening inventory can report zero/unavailable valuation until a later purchase establishes a cost. This can distort early COGS and reports.

**Recommended fix (not implemented):** Feed opening cost into Inventory's existing cost policy or mark the opening quantity explicitly uncosted with a clear status. Do not write average cost directly outside Inventory.

## P1-4 — Purchase-price unit meaning is ambiguous

**Observation:** `last_purchase_cost` and `default_purchase_cost` are treated as per-purchase-pack in costing code, while the product form labels the field simply as “Your Cost (Rs.)” and does not expose the pack basis.

**Impact:** A user can enter a per-piece cost expecting per-piece semantics and get a value interpreted against a pack factor. This can make purchase price, valuation, and production-price automation inconsistent.

**Recommended fix (not implemented):** Make the per-pack/per-base label explicit in product management, or normalize stored purchase price to stock units with a documented migration. Do not silently reinterpret existing rows.

## P2-1 — No production product-management surface

**Observation:** `ProductDetails.tsx` has Overview, Transactions, Purchases, and Sales tabs. It has no Production tab, no production history payload, and no product-level production action. Production is reachable only through Warehouse navigation.

**Impact:** Users cannot inspect produced quantities, latest production cost, or production history from the product they are managing. Production costs and purchase prices are not clearly distinguished in product management.

**Recommended fix (not implemented):** Reuse `WarehouseProductionEntry` with a product filter, add a production tab gated by `warehouse.production.view`, and link “Create production” to the existing workflow with the product preselected.

## P2-2 — No product classification for manufactured products

**Observation:** `products.product_type` supports only `simple|composite`; the HTTP product requests do not validate it, the DTO does not carry it, and the form hard-codes `simple`.

**Impact:** The UI cannot reliably distinguish purchased and manufactured products, and cannot decide when to show production actions or history.

**Recommended fix (not implemented):** Do not add a parallel flag. Define the intended semantics of the existing `product_type` (or add a single compatible production-eligibility field) and make it writable, validated, and visible.

## P2-3 — Retail quick-adjust remains base-unit-only and truncates decimals

**Observation:** `AdjustStockDialog.tsx` uses `parseInt()` and `/inventory/adjust` has no idempotency key. Warehouse adjustments are unit-aware and preserve entered units; the Retail dialog is not.

**Impact:** Retail users can accidentally truncate fractional quantities and can double-submit a quick adjustment.

**Recommended fix (not implemented):** Reuse the Warehouse unit-aware adjustment path or fix the Retail dialog separately without changing Warehouse behavior.

## P2-4 — Production reversal is conservatively broad

**Observation:** Any later inventory movement for the product blocks production reversal, even a later purchase that is unrelated to produced stock.

**Impact:** A legitimate reversal may be blocked after ordinary purchasing. This is safe but operationally restrictive.

**Recommended fix (not implemented):** Introduce lot/batch identity only if the business requires partial production-lot reversal. Do not remove the safety guard without a replacement.

## P3 — Missing manufacturing and WMS features

Raw materials, BOM, WIP, stages, machines, scheduling, MRP, lot/serial tracking, bin locations, and staged receiving are not implemented. They are not required for the current lightweight Warehouse model and were not treated as defects in this audit.

## Unverified risks

- Concurrent sales/adjustments were not stress-tested. The code uses row locks, but no parallel test proves the outcome.
- Browser/mobile workflows were not executed; UI findings are code inspection only.
- Large-dataset query performance was not measured.
- Full financial report reconciliation is limited by the existing report test failures.
