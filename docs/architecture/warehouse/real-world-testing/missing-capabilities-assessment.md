# Warehouse Missing-Capabilities Assessment

This is a need-versus-want assessment based on the scenarios and defects observed. It is not an implementation plan.

## Must have

| Capability | Why | Evidence | Smallest response |
|---|---|---|---|
| Enforce non-negative stock | A sale of 10 against 3 must not silently create -7 | WH-020 simulation; baseline SalesTest failure | Fix the stock guard and add SaleService/HTTP regression tests |
| Reject or explicitly handle zero-cost production | Zero-cost stock corrupts valuation and COGS | WH-028 simulation | Add a server-side business rule; do not trust frontend |
| Cost opening stock through Existing Inventory policy | Opening stock is currently uncosted | `CostingTest::test_opening_stock...` | Feed opening cost into Inventory or mark it explicitly uncosted |
| Clarify purchase-price unit | Users cannot tell per-pack from per-base | Product form label; `CostResolver` semantics | Make the unit explicit and preserve legacy meaning |
| Correct the existing report shape failures | Inventory/dashboard reports disagree with actual data | Eight baseline failures | Repair report contracts/tests without weakening assertions |
| Keep production reversal guarded | Blind reversal can corrupt stock | Reversal tests pass | Preserve the current no-later-movement guard |

## Should have

| Capability | Why | Evidence | Smallest response |
|---|---|---|---|
| Product production tab and action | Production is otherwise invisible from product management | ProductDetails has no production tab/action | Reuse existing production index/detail; add product filter and preselect |
| Company-scoped production price automation | Requested production-oriented workflow; currently absent | WH-032 simulation | Add a false-by-default company setting and atomic post-commit update |
| Product-level production history | Users need latest cost/produced quantity in context | No production payload in ProductController::show | Add read-only query and tab |
| Retail quick-adjust idempotency and decimals | Retail path truncates decimals and can double-post | `AdjustStockDialog.tsx`; `/inventory/adjust` | Reuse/wrap existing adjustment service |
| Reorder/low-stock operational alert | Low-stock data exists but no proactive action | Dashboard and product filters | Use existing threshold; avoid a new alert subsystem |
| Stock count/reconciliation workflow | Adjustments exist but physical count is delta-based | Warehouse adjustments UX | Add a count-to-delta helper if operators require it |
| Purchase price history | Purchase cost ambiguity otherwise remains invisible | No audit trail for price fields | Small append-only price history or audit entries |
| Production cost report | Production costs are visible per entry but not summarized by product | Production list and dashboard only | A product production report using existing entries |

## Nice to have

- Production templates / standard costs.
- Bulk stock adjustments.
- CSV production import.
- Supplier-specific product pricing.
- Customer-specific pricing / credit limits.
- Barcode-driven production or adjustment.
- Landed-cost allocation, if freight/labour is material to valuation.

## Not needed for the current model

- Bin/location management and multi-warehouse WMS.
- Stock reservations.
- Full purchase-order approval workflow.
- Complex multi-stage receiving.
- Generic workflow engine.
- Production scheduling, machines, MRP.
- EAV product attributes.

## Future extension, not a defect

- Bills of materials and raw-material consumption.
- WIP, production stages, yield/wastage.
- Lot/serial/expiry tracking.
- Inter-company transfers and wholesale price lists.
- True production-lot reversal.

These become necessary only if the business moves beyond lightweight finished-stock production. They should not be added merely because they exist in larger systems.

## Priority summary

1. **P0:** negative-stock sale guard.
2. **P1:** zero-cost production, opening-stock valuation, purchase-price unit semantics, report contract fixes.
3. **P1/P2:** production product-management surface and optional price automation.
4. **P2:** retail quick-adjust, stock-count UX, reorder/alerts, price history.
5. **P3/Future:** BOM, WIP, lots, transfers, WMS.
