# Inventory and Adjustment Stories

## E1 — Physical stock count

The current workflow is a **delta adjustment**, not a counted-quantity-to-delta screen:

```text
current stock 250
actual count 245
user chooses Remove 5
```

Exact count, shortage, surplus and damaged stock can be represented as add/remove adjustments. A dedicated count sheet is not implemented.

**Verdict:** PARTIAL. Operationally usable, but the user must calculate the delta.

## E2 — Repeated adjustments

`WarehouseOperationsTest` confirms:

- Adjustment writes an Inventory movement.
- Previous balance 0 → running 5.
- Reason and user are recorded.
- Duplicate idempotency key produces one movement.

The Warehouse adjustment page is unit-aware; entered unit and quantity are stored in `packaging_name` / `packaging_quantity`.

**Verdict:** PASS.

## E3 — Correcting an incorrect adjustment

Historical movements are not edited. The supported correction is a new compensating adjustment. This preserves the ledger and is the correct approach.

**Verdict:** PASS by design.

## E4 — Valuation after adjustment

Positive adjustments now follow a company policy:

- inherit current average,
- require an operator-entered acquisition cost,
- or leave the added quantity uncosted.

Negative adjustments consume existing stock and do not change average cost. Historical movements are not rewritten. Negative-stock provisional costing remains a separate design limitation.

**Verdict:** PASS for the implemented positive-adjustment policies; PARTIAL for negative-inventory costing.

## E5 — Archived and zero-stock products

- Archived products are hidden from new pickers and rejected for purchases/production.
- Zero-stock products can be adjusted and displayed.
- Over-sale is rejected unless the company explicitly permits negative stock.

**Verdict:** PASS for tested paths. Browser UI behavior is unverified.

## Adjustment gap

The Retail `AdjustStockDialog` still uses base units, `parseInt` and no idempotency key. Warehouse adjustments are the unit-aware path.
