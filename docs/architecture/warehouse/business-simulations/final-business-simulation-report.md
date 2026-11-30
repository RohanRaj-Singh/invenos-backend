# Final Business Simulation Report

**Branch:** `variation/clothing-erp`  
**HEAD:** `2f276ab2611a55e43220b4fbc64ec0ba4e0003e9`  
**Overall verdict:** **READY WITH DOCUMENTED LIMITATIONS**

The prior negative-sale, zero-cost-production, opening-stock, report-shape, product-production, price-automation, purchase-deletion, and partial-return COGS gaps are addressed. Remaining limitations are policy depth, concurrency proof, and browser verification.

## P0 — Purchase deletion after stock has been sold (resolved)

```text
Purchase 100 @ 100
Sell 40
Stock 60
Attempt purchase deletion -> blocked before mutation
Stock remains 60
Sale COGS remains 100 / unit
```

The purchase lifecycle now requires every product receipt to have no later inventory transaction. `REV-` no longer bypasses the stock guard. Unused purchases remain deletable. See `transaction-integrity/p0-purchase-reversal-verification.md`.

## P1 — Partial-return COGS (resolved)

`CogsReportService` now nets returned base quantity at the original sale-item cost. Saleable returns always reverse COGS; non-restocking/damaged returns use the company policy snapshotted on the completed return. Day Book, Financial Overview and Sales Profit use the same calculation. See `transaction-integrity/p1-return-cogs-implementation.md`.

## Separate verdicts

| Area | Verdict |
|---|---|
| Product Lifecycle | PARTIAL |
| Purchasing Lifecycle | PASS for tested flows |
| Sales Lifecycle | PARTIAL |
| Production Lifecycle | PARTIAL |
| Inventory Adjustments | PARTIAL |
| Transaction Deletion and Reversal | PARTIAL — purchase deletion fixed, remaining lifecycle gaps |
| Customer Returns | PARTIAL |
| Supplier Returns | PARTIAL |
| Inventory Valuation | PARTIAL |
| COGS | PASS for tested flows |
| Financial Reconciliation | PARTIAL |
| Unit Conversion | PASS for tested paths |
| Permissions and Isolation | PASS |
| User Experience | PARTIAL (no browser verification) |
| Operational Completeness | FAIL |

## Answers to the business questions

1. **Purchase 1,000, sell 700, return 100, value remaining 400?**  
   The stock and weighted-average mechanics support it, but partial-return profit reporting cannot be trusted until COGS is allocated correctly.

2. **Produce finished goods, sell them, correct a production mistake?**  
   Production, costing and guarded reversal work. Correction after later stock activity is intentionally blocked; there is no edit/cancel workflow.

3. **Delete a purchase without corrupting prior COGS?**  
   Unsafe deletion is now rejected. Unused purchases delete; consumed purchases are blocked before stock, balances or audit history change.

4. **Customer return after three later purchases?**  
   The return suite works for stock/refunds/credits and uses the original sale cost for restock. COGS reporting remains wrong for partial returns.

5. **Partially paid sale later cancelled?**  
   Sale deletion restores stock, reverses linked cash rows, updates customer balance, and audits the deletion. COGS is report-derived rather than a persisted reversal.

6. **Distinguish damaged and saleable returns?**  
   Yes in return tests: restock vs stock-in-and-write-off, plus refund/credit paths.

7. **Explain a product’s stock balance?**  
   For normal purchase/sale/adjustment/production flows, yes through inventory movements and references. After unsafe purchase deletion, the balance is not economically explainable.

8. **Trace cost from purchase/production to sale?**  
   Purchase/production set weighted-average cost; sale items snapshot `cost_price`. Genealogy links exist. Purchase deletion and report COGS remain gaps.

9. **Can an ordinary employee operate it?**  
   Partially. Forms are direct and unit-aware, but delete versus return versus reverse is not clear enough, and unsafe purchase deletion is not blocked.

## Verified tests

```text
Full backend suite: 672 passed, 5 failed, 3799 assertions
Business simulation/valuation suite: 37 passed
Warehouse production suite: 21 passed
TypeScript: passed
Production build: passed
git diff --check: clean
```

The five remaining baseline failures are branding ×2, sale cascade, example route auth, and profile deletion. No new test failure remains in the simulation/payment/report suites.

## Not tested

- Browser-level UI journeys and mobile viewport.
- True concurrent sale/purchase writes.
- Large-dataset performance.
- Full multi-report month-end reconciliation.
- Return COGS report under all dispositions.

## Smallest prioritized remediation

1. **P0:** complete — unsafe purchase deletion is blocked.
2. **P1:** complete — returned COGS now uses returned base quantities and original cost snapshots.
3. **P1:** add a concurrency regression for sales/adjustments.
4. **P1:** define and test positive-adjustment costing.
5. **P2:** stock-count UX, purchase-price history, product manufacture classification.
6. **P3:** BOM/WIP/lots/WMS/transfers only if the business model requires them.

Remaining work is policy depth and verification, not the core return-COGS defect.
