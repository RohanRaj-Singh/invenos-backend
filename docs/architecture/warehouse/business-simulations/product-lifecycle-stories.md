# Product Lifecycle Stories

## A1 — A new product enters the warehouse

### Initial state

No product, zero stock, one Warehouse company with inventory/product/sales/purchase capabilities.

### Journey

1. Open Inventory → Create Product.
2. Enter name, SKU, base unit, opening stock, purchase price, selling price.
3. Optionally configure pack relationships.
4. Save; inspect product detail and stock movement.
5. Edit price or threshold; archive; inspect history.

### Actual result

- Product creation and unit configuration work.
- Opening stock now enters Inventory’s average-cost policy when a cost is supplied; without a cost it is marked uncosted.
- Product archive/unarchive and transaction history work.
- `product_type` remains a two-value field (`simple|composite`), is not validated by the API, and the form hard-codes `simple`. There is no reliable “manufactured” classification.
- Unit conversion is supported through the existing base/selling/measurement model.

**Verdict:** PARTIAL — product lifecycle works; manufacturing classification is unresolved and not invented.

## A2 — Purchase unit differs from stock and selling units

### Story

Buy cartons, hold pieces, sell pieces and cartons.

### Actual result

- Purchase 5 cartons × 20 = 100 pieces is recorded by the existing purchase conversion.
- Production 5 cartons × 20 = 100 pieces is normalized and valued per piece.
- Warehouse adjustment 2 cartons × 20 = 40 pieces is normalized.
- Sale unit factors come from `selling_units.quantity`.
- Historical production rows preserve the entered unit, factor and stock-unit snapshot.

**Verdict:** PASS for tested purchase, production and Warehouse adjustment paths. Purchase pack quantity still comes from the request, not a server-side product mapping.

## A3 — Prices change over time

### Actual result

- Sale items preserve `cost_price` at the time of sale; changing product prices later does not rewrite historical sale COGS snapshots.
- Product purchase price can be edited manually.
- Production can update `default_purchase_cost` only when the company setting is enabled; reversal does not restore an old price.
- Historical production entries preserve their own unit cost.
- There is no purchase-price history/audit beyond the production price audit entry.

**Verdict:** PARTIAL. Historical sale cost snapshots are safe; purchase-price history is not available.

## Product lifecycle gaps

- No manufactured/purchased classification usable by the UI or API.
- No product-level production tab before this audit; it now exists for authorized Warehouse users.
- No purchase-price history.
- Changing base unit after transactions is not comprehensively guarded; historical snapshots are the only protection.
