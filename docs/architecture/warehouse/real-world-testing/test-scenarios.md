# Warehouse Real-World Test Scenarios

**Status key:** PASS, FAIL, PARTIAL, BLOCKED, NOT TESTED.  
**Evidence:** automated service/HTTP tests unless marked code audit or unverified.

| ID | Scenario | Actual result | Status | Evidence / reason |
|---|---|---|---|---|
| WH-001 | Create Warehouse company | Company with `business_type=warehouse` gets Warehouse profile/navigation and isolated data | PASS | `WarehouseOperationsTest`, capability tests |
| WH-002 | Create products | Simple products and units work; manufactured/purchased classification does not exist | PARTIAL | `ProductsTest`; `product_type` is unused `simple/composite`, not writable |
| WH-003 | Add opening stock | Quantity/movement works; opening stock is not valued as average cost | PARTIAL | `ProductService::create` → `recordOpeningStock`; `CostingTest::test_opening_stock_is_not_blended...` |
| WH-004 | Purchase and receive stock | One purchase movement, stock and supplier payable recorded | PASS | `WarehouseOperationsTest::test_warehouse_purchase...` |
| WH-005 | Sell wholesale stock | Sale deducts stock, snapshots COGS, records receivable/payment | PASS | `RealWorldSimulationTest::test_wh008...` |
| WH-006 | Stock adjustment | Add/remove/damage/lost/ found reasons work; Warehouse path supports units | PASS | `WarehouseOperationsTest`, `ProductionTest` adjustment unit tests |
| WH-007 | Product production | Unit-normalized receipt, cost, history and reversal work | PASS | `ProductionTest` 20 tests |
| WH-008 | Purchase → stock → sale → profit | Stock 70, purchase outstanding 6000, sale outstanding 2500, COGS 100, gross profit 1500 | PASS | `RealWorldSimulationTest::test_wh008...` |
| WH-009 | Purchase → return to supplier | Stock and supplier effects covered by return suite | PASS | `PurchaseReturnTest`, full suite |
| WH-010 | Purchase → sale → customer return | Restock/non-restock/refund/credit paths covered | PASS | `ReturnServiceTest`, `SaleReturnTest` |
| WH-011 | Purchase → production → sale | Production and subsequent sale work; no raw-material consumption model exists | PARTIAL | `RealWorldSimulationTest::test_wh011...`; no BOM |
| WH-012 | Multiple purchases at different costs | Weighted average: 100@100 + 100@120 = 200 @110 | PASS | simulation + `CostingTest` |
| WH-013 | Production at different costs | Production cost is weighted into average; purchase-price automation is absent | BLOCKED | no `production` setting or price-update path; `RealWorldSimulationTest::test_wh032...` |
| WH-014 | Purchase unit ≠ stock unit | Pack factor converts to base quantity and base cost | PASS | `CostingTest::test_pack_cost...` |
| WH-015 | Production unit ≠ stock unit | 5 cartons ×20 =100 pieces; cost per stock unit 250 | PASS | `ProductionTest`, simulation |
| WH-016 | Adjustment in alternate unit | 2 cartons ×20 =40 pieces; entered unit retained | PASS | `ProductionTest` adjustment tests |
| WH-017 | Fractional units | 500 g → 0.5 kg works; stock is rounded to 2 decimals; retail quick-adjust still truncates integers | PARTIAL | `ProductionTest` measurement conversion; `AdjustStockDialog.tsx` |
| WH-018 | Invalid unit conversion | Cross-product/unsupported unit rejected without movement | PASS | `ProductionTest` invalid/unit tests |
| WH-019 | Change unit configuration after transactions | Production stores factor snapshots; purchase line history is stored, but changing configuration later is not systematically blocked/tested | PARTIAL | production snapshot test; purchase line snapshots |
| WH-020 | Insufficient stock sale | Current stock 3, sale 10 succeeds and leaves **-7** | FAIL | `RealWorldSimulationTest::test_wh020...`; existing SalesTest failure |
| WH-021 | Concurrent sales | No concurrency test; no observed result | NOT TESTED | no parallel transaction test |
| WH-022 | Concurrent adjustments | Idempotency is tested; simultaneous-writer behavior is not | PARTIAL | duplicate adjustment test; no race test |
| WH-023 | Duplicate production submission | One entry and one stock receipt | PASS | `ProductionTest::test_duplicate_production...` |
| WH-024 | Duplicate stock adjustment | Idempotency key returns one movement | PASS | `WarehouseOperationsTest::test_duplicate_adjustment...` |
| WH-025 | Archived product | Purchase and production are rejected; no movement is posted | PASS | `RealWorldSimulationTest::test_wh025...` |
| WH-026 | Zero/negative/no-history stock | Zero-stock handling exists; negative stock can be created by over-sale | FAIL | WH-020 |
| WH-027 | Large inventory dataset | Not measured | NOT TESTED | no performance fixture |
| WH-028 | Production zero/invalid cost | Negative costs rejected; zero total cost is accepted and posts stock at zero unit cost | FAIL | `RealWorldSimulationTest::test_wh028...` |
| WH-029 | Reversal with no further activity | Reverses stock and restores prior average/uncosted state | PASS | `ProductionTest` reversal tests |
| WH-030 | Reversal after partial sale | Rejected; original entry remains posted | PASS | simulation + ProductionTest |
| WH-031 | Reversal after adjustment | Rejected; original entry remains posted | PASS | `ProductionTest::test_reversal...adjustment` |
| WH-032 | Purchase-price automation | No production settings key, no listener, no price update | BLOCKED | simulation; settings audit |
| WH-033 | Purchase payment lifecycle | Payment/ledger suite passes | PASS | `PaymentsTest`, full suite |
| WH-034 | Sale payment lifecycle | Payment/ledger suite passes | PASS | `PaymentsTest`, full suite |
| WH-035 | Purchase deletion/cancellation | Lifecycle paths exist; cancellation is not a separate stock-document workflow | PARTIAL | lifecycle tests/code |
| WH-036 | Sale deletion/reversal | Lifecycle paths exist; no separate sale reversal document | PARTIAL | lifecycle tests/code |
| WH-037 | Returns and payments | Refund, credit, and reversal paths pass | PASS | `ReturnServiceTest` |
| WH-038 | Financial reconciliation | Stock/outstanding values reconcile in the tested flow; full reports have baseline failures | PARTIAL | simulation; `ReportsTest`, `FinancialReportsTest` |
| WH-039 | Unauthorized Warehouse access | Salesman and disabled capability are blocked; admin works | PASS | `WarehouseOperationsTest` |
| WH-040 | Cross-company product access | Adjustments, production, purchases are company-scoped | PASS | isolation and Warehouse tests |
| WH-041 | Company switching | M4 context/isolation tests pass | PASS | full suite / M4 tests |
| WH-042 | Disable capability with existing data | Dashboard and production routes are blocked; data remains | PASS | `WarehouseOperationsTest`, `ProductionTest` |
| WH-043 | First-time Warehouse user | Code has Warehouse dashboard/actions, but no browser session was run | NOT TESTED | UI code audit only |
| WH-044 | Daily Warehouse operations | Service workflows exist; no browser click-through/performance observation | NOT TESTED | UI code audit only |
| WH-045 | Product management | No production section, production history tab, or product-level production action | FAIL | `ProductDetails.tsx` tabs/actions; no production props/routes |
| WH-046 | Error recovery | Backend validation messages exist; no browser/form recovery test | PARTIAL | code/tests only |
| WH-047 | Mobile/small screen | Responsive classes exist; no viewport test was run | NOT TESTED | UI code audit only |

## Scenario suite summary

The executable simulation suite is `tests/Feature/Warehouse/RealWorldSimulationTest.php`.

- 8 scenario/observation tests passed.
- Existing Warehouse tests: 9 operations + 20 production.
- Full suite: 635 passed, 8 baseline failures, 3635 assertions.

A passing scenario test can still describe a defect: WH-020, WH-028, and WH-032 are observation tests that deliberately assert current behavior and are documented as failures in the audit.
