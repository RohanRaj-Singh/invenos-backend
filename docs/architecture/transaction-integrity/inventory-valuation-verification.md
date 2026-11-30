# Inventory Valuation Verification

**Verdict:** COMPLETE WITH DOCUMENTED LIMITATIONS

## Implemented

- Company policy `accounting.positive_adjustment_valuation`:
  - `average` (default)
  - `enter_cost`
  - `uncosted`
- Positive Warehouse adjustments use the policy, normalized stock quantity, idempotency and Inventory-owned valuation.
- Negative adjustments and stock decreases remain unchanged.
- Negative inventory remains a company-level operational feature.
- Negative-inventory provisional costing remains design-only.

## Positive adjustment results

| Requirement | Result |
|---|---|
| Physical surplus inherits existing average | PASS |
| Operator-entered cost weighted average | PASS |
| Uncosted quantity without fabricated value | PASS |
| Negative adjustment unaffected | PASS |
| Repeated adjustments | PARTIAL — duplicate/idempotency covered; varied repeated sequence not separately automated |
| Unit conversion positive adjustment | PARTIAL — existing unit-aware adjustment path, not re-tested with valuation policy |
| Archived product | PASS via existing archived adjustment coverage |
| Cross-company isolation | PASS via existing company scoping tests |

## Negative inventory observations

| Requirement | Result |
|---|---|
| Sale rejected when negative disabled | PASS |
| Sale allowed when company enables negative | PASS |
| Sale before any purchase | PASS — COGS unresolved/null |
| Purchase fully covering negative quantity | PASS — stock becomes positive; average set from purchase |
| Purchase partially covering negative quantity | NOT TESTED |
| Multiple purchases after negative | PASS — average moves; earlier sale cost remains unchanged |
| Multiple negative sales / partial coverage | NOT TESTED |
| Customer return after cost reconciliation | NOT TESTED |
| Sale deletion before/after reconciliation | NOT TESTED |

## Financial/report checks

- `CogsReportService` continues to use original sale-item snapshots and returned base quantities.
- Positive-adjustment valuation does not rewrite historical sale COGS.
- The policy is company-scoped and validated.
- Existing COGS report tests remain green.

## Concurrency and restoration

- Inventory writes use row locking; no true parallel-writer test was added.
- Purchase deletion is conservatively blocked after later inventory activity.
- Purchase restoration after deletion was not re-audited under new subsequent activity; no unsafe restore code was added in this milestone.

## Verification

```text
PositiveAdjustmentValuationTest: 5 passed
NegativeInventoryCostingTest: 2 passed
Full backend suite: 672 passed, 5 failed, 3799 assertions
Previous baseline: 664 passed, 5 failed
TypeScript: passed
Production build: passed
git diff --check: clean
```

The five failures are the existing baseline: branding HTTP, branding required name, sale cascade, example route authentication, profile deletion.

## Remaining risks

- Negative-stock sale COGS can remain unresolved; no provisional reconciliation exists.
- No damaged-vs-non-restocking disposition schema beyond `restock`.
- No closed-period return-date policy.
- No concurrency proof for sales/adjustments/purchases/returns.
- No purchase-restore regression after later activity.
- No browser-level verification.
