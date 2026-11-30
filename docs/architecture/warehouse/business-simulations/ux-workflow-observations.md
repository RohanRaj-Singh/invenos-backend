# UX Workflow Observations

**Method:** code and component inspection plus HTTP/Inertia tests. No browser E2E or mobile viewport test was run. Click counts are not claimed.

## Product lifecycle

- Create/edit product gives quick entry for name, cost, selling price, unit, opening stock.
- “Purchase Price per Stock Unit” is now explicit.
- Production history is available on the product page for authorized Warehouse users.
- “Record production” deep-links to the existing production workflow with the product preselected.
- Product type still displays “Simple” and cannot represent “manufactured.”

## Purchasing

- Purchase creation and supplier selection are direct.
- The purchase screen does not warn that deleting a bill after partial sale can invalidate stock; the lifecycle action looks like a normal deletion.
- No sale/purchase edit workflow exists; users need to discover returns or deletion.

## Sales

- POS flow calculates totals, stock, and payment effects.
- Insufficient stock now shows a backend error instead of silently overselling.
- Deleting a sale is a lifecycle/recycle-bin action; the difference between delete, return, and reverse is not explained in the sale screen.
- Partial-return financial reporting can overstate profit; no UI warning.

## Production

- Product/unit selection, conversion preview, cost breakdown, stock cost and confirmation are present.
- Zero-cost submission is now blocked server-side; the frontend error should appear on the cost field.
- Reversal explains its safety restriction.
- Production history is reachable from both Warehouse and product management.

## Adjustments

- Warehouse adjustment shows current stock, unit selection, normalized quantity and resulting stock.
- Physical count is still a delta workflow; no counted-quantity interface.
- Retail quick-adjust remains separate, base-only, integer-truncating and non-idempotent.

## Error recovery

Backend validation now covers:

- Negative stock by company policy.
- Zero/negative production cost.
- Unit ownership and conversion.
- Duplicate production/adjustment/checkout keys.
- Archived products.
- Cross-company access.

Unresolved UX problems:

- Purchase deletion can produce a nonsensical negative balance without a clear “blocked” explanation.
- Partial-return profit reports do not expose that COGS was excluded for the whole sale.
- The UI does not explain that COGS is report-derived rather than a posted ledger.

## Mobile

Responsive classes and stacked forms exist. No narrow-viewport interaction was executed, so mobile usability remains unverified.
