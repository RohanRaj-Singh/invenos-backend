# Missing Capabilities Assessment — Business Simulations

## Must have

| Capability | Demonstrated need | Smallest safe response |
|---|---|---|
| ~~Correct partial-return COGS~~ | **Resolved** — net COGS uses returned base quantity and original sale cost | Keep `CogsReportService` as the shared calculation |
| ~~Block unsafe purchase deletion~~ | **Resolved** — later-movement guard blocks unsafe deletion | Keep the conservative lifecycle policy and regression tests |
| Distinguish delete/reverse/return | C5/B3 | Explain each action and use the correct lifecycle path |
| Preserve purchase-price history | A3 | Small append-only price log or audit event on manual/automatic changes |
| COGS visibility on product/sale detail | G1–G4 | Show line COGS and historical return basis without a new ledger |
| Concurrency test/guard | C8 | At minimum add a parallel-sale regression test and confirm lock/guard behavior |
| Costed positive adjustments policy | E4 | Define whether add-stock adjustments need a cost; otherwise mark uncosted |

## Should have

- Stock-count-to-delta workflow (count sheet) for E1.
- Purchase receiving documents / partial receiving only if actual deliveries are partial.
- Product classification for manufactured vs purchased; reuse `product_type` rather than a new parallel flag.
- Supplier refund allocation visibility.
- Explicit sale reversal/compensation workflow if sale editing is required.
- Production lot identity if partial-lot reversal becomes necessary.

## Nice to have

- Purchase-price history UI.
- Production standard costs/templates.
- Reorder alerts (existing threshold can drive them).
- Barcode-assisted stock count.
- Landed-cost allocation when freight/labour materially affects valuation.

## Not needed for current model

- Bin/location WMS.
- Stock reservations.
- Multi-warehouse transfers.
- Full purchase-order approvals.
- MRP, machines, scheduling, BOM/WIP.
- Generic workflow engines.

## Future extension

- Batch/lot/expiry tracking.
- Cross-company transfers and wholesale price lists.
- Customer-specific pricing and credit controls.
- Raw-material consumption and production yield.

## Priority

1. **P0:** purchase deletion after stock consumption.
2. **P1:** partial-return COGS reporting.
3. **P1:** explicit stock/COGS lifecycle reconciliation.
4. **P1:** concurrency proof or guard.
5. **P2:** stock count UX, purchase-price history, product classification.
6. **P3:** advanced WMS/manufacturing.
