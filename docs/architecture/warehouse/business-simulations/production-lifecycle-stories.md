# Production Lifecycle Stories

## D1 — First production entry

Tested:

```text
Product: finished piece
Production: 5 cartons × 20 = 100 pieces
Total cost: 25,000
Unit cost: 250 / piece
```

Recorded:

- Production entry with entered quantity, unit, factor, stock-unit snapshot.
- Inventory receipt type `production`.
- 100 pieces in `company_product_stock`.
- Average cost 250.
- Product production tab/history and “Record production” link for authorized users.

**Verdict:** PASS.

## D2 — Multiple production batches at different costs

Production uses the same weighted-average policy as purchases. Batch 100 @ 100 + 100 @ 120 should yield 200 @ 110. The exact two-batch production test was not separately executed, but the shared `applyIncomingCost` path and purchase weighted-average tests prove the mechanism.

**Verdict:** PARTIAL (mechanism proven; exact fixture not automated).

## D3 — Production → sale → return

Tested production → sale:

```text
Production 100 pieces @ 250
Sale 20 pieces
Stock 80
COGS snapshot 250 / piece
```

Return behavior uses the original sale item cost for restocked sale returns, which is the correct historical-cost basis. Profit-report partial-return COGS handling is nevertheless flawed (see financial document).

**Verdict:** PARTIAL.

## D4 — Production reversal before further movement

Reversal:

- Checks current stock.
- Checks no later inventory movement.
- Subtracts normalized quantity.
- Restores previous average cost and uncosted quantity.
- Keeps the original entry and writes a `production-reversal` movement.

**Verdict:** PASS.

## D5 — Production reversal after partial sale

Produce 10, sell 3, attempt reversal. Reversal is rejected; entry remains posted; stock remains 7.

**Verdict:** PASS for safety.

## D6 — Production reversal after adjustment

Produce, adjust stock, attempt reversal. Reversal is rejected.

**Verdict:** PASS for safety.

## D7 — Zero, incomplete, negative and invalid production costs

- Negative costs rejected.
- Zero total cost now rejected before creating a production entry.
- Invalid input rejected by HTTP validation.
- Missing server-normalized quantity is not trusted.
- Fractional units are normalized to two-decimal stock precision.

**Verdict:** PASS after remediation.

## D8 — Production price automation

Company setting:

```text
production.update_purchase_price_from_cost = false by default
```

Enabled path:

- Production commits successfully.
- Normalized stock-unit cost updates `default_purchase_cost`.
- Audit event `production.purchase_price_updated` records previous/new price and production reference.
- Manual purchase-price changes remain possible.
- Disabled path preserves the price.
- Duplicate requests do not update twice.
- Reversal does not restore an old price.

**Verdict:** PASS for tested policy.

## D9 — Production deletion or cancellation

Only guarded reversal exists. There is no delete/cancel operation. Reversal after any later stock movement is blocked; the operational alternative is a compensating adjustment, not deletion.

**Verdict:** NOT SUPPORTED / acceptable for now; do not add blind deletion.

## Production limitations

- No BOM, raw materials, WIP, stages, machines, scheduling or MRP.
- No lot identity; reversal is product-movement conservative.
- No production-specific report beyond filtered history.
