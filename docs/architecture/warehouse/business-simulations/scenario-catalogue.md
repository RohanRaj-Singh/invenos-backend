# Warehouse Business Simulation Catalogue

**Repository:** `variation/clothing-erp`  
**HEAD:** `2f276ab2611a55e43220b4fbc64ec0ba4e0003e9`  
**Method:** service/HTTP integration tests, direct persisted-record inspection, and code tracing. No browser or concurrent-writer test was run.

## Simulation library status

| ID | Business story | Status | Primary evidence |
|---|---|---|---|
| A1 | New product enters warehouse | PARTIAL | Products create/archive tests; `product_type` is unused |
| A2 | Purchase/selling/stock units differ | PASS | `CostingTest`, production unit tests |
| A3 | Prices change over time | PARTIAL | Sale item cost snapshot; no purchase-price history |
| B1 | Normal supplier purchase | PASS | simulation + Warehouse operations |
| B2 | Three purchases at different costs | PASS | simulation weighted average |
| B3 | Purchase deletion after stock sold | **PASS — deletion blocked** | later-movement guard; stock/COGS unchanged |
| B4 | Purchase edit after receipt | NOT SUPPORTED | no edit-through-ledger workflow |
| B5 | Supplier returns | PASS | `PurchaseReturnTest`, `ReturnServiceTest` |
| B6 | Payment then purchase deletion | PASS for unused purchase; unsafe deletion blocked | lifecycle reverses cash; later stock consumption blocks deletion |
| C1 | Normal wholesale sale | PASS | simulation |
| C2 | Sale with different product costs | PARTIAL | line COGS snapshots exist; multi-line story not executed |
| C3 | Partial customer return | PASS | `ReturnServiceTest`, `SaleReturnTest`, `ReturnCogsTest` |
| C4 | Full customer return | PASS | return suite |
| C5 | Sale deleted after payment | PASS with caveat | stock restored, audit logged; COGS is report-derived |
| C6 | Sale edited after payment | NOT SUPPORTED | no sale edit/reversal endpoint |
| C7 | Sale with insufficient stock | PASS after remediation | simulation rejects and leaves stock |
| C8 | Duplicate/concurrent sales | PARTIAL | duplicate checkout passes; true concurrency not tested |
| D1 | First production entry | PASS | production suite |
| D2 | Multiple production batches | PARTIAL | weighted-average mechanism tested; 3-batch story not executed |
| D3 | Production → sale → return | PARTIAL | production/sale tested; return COGS report defect |
| D4 | Production reversal before movement | PASS | production reversal tests |
| D5 | Production reversal after partial sale | PASS | blocked with stock unchanged |
| D6 | Production reversal after adjustment | PASS | blocked with stock unchanged |
| D7 | Zero/incomplete production cost | PASS after remediation | zero rejected; negative rejected |
| D8 | Production price automation | PASS after remediation | opt-in setting, normalized cost, audit row |
| D9 | Production deletion/cancellation | NOT SUPPORTED | only guarded reversal exists |
| E1 | Physical stock count | PARTIAL | adjustment delta workflow; no count UI |
| E2 | Repeated adjustments | PASS | Warehouse adjustment tests |
| E3 | Adjustment correction | PASS via compensating adjustment | no historical edit |
| E4 | Valuation after adjustment | PASS for positive policy; negative adjustments unchanged | average/enter_cost/uncosted policies tested |
| E5 | Archived/zero-stock products | PASS | archived rejection tests |
| F1 | Complete business lifecycle | PARTIAL | stock/financial flow tested; all reports not reconciled |
| F2 | Multiple mistakes | PARTIAL | several recovery paths; unsafe purchase deletion now blocked |
| F3 | Month-end reconciliation | PARTIAL | report contracts and return COGS fixed; full multi-report reconciliation not automated |
| G1 | Return after later purchases | PASS | original sale cost snapshot; net COGS by returned base quantity |
| G2 | Return after price change | PASS | historical sale cost snapshot preserved |
| G3 | Supplier refund after sales | PARTIAL | stock/refund paths exist; full COGS reconciliation not proven |
| G4 | Payment before reversal | PASS for unused purchase; unsafe deletion blocked | cash ledger reversal and lifecycle guard tested |
| G5 | Expenses/additional costs | NOT SUPPORTED | no landed-cost allocation |
| G6 | Zero/negative values | PASS | validation and cost rejection tests |

## Baseline executed

- Full suite: **672 passed, 5 failed, 3799 assertions**.
- Baseline failures: branding HTTP, branding required name, sale cascade, example route auth, profile deletion.
- Simulation/COGS/valuation tests: **37 passed**.
- TypeScript and production build passed.
- `git diff --check` clean.

## Key conclusions

1. The ordinary purchase → sale → return happy path is coherent.
2. Production unit and cost normalization works and reversal is guarded.
3. **Purchase deletion is now blocked when any later inventory movement exists for a purchased product.** Unused purchases remain deletable.
4. **Partial-return COGS now uses returned base quantity and original sale-item cost**, with a company policy for non-restocking returns.
5. Product/sale/purchase genealogy is linkable for inventory and financial rows. The P0 purchase-deletion narrative and P1 partial-return COGS are now safe; remaining limitations are policy depth and concurrency proof.
