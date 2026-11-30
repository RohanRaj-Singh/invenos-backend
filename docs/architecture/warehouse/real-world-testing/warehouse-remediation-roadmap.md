# Warehouse Remediation Roadmap

This is the smallest evidence-based remediation list. Nothing here was implemented during the audit.

## P0 — Must fix before a real pilot

### 1. Enforce non-negative stock

- **Evidence:** WH-020 simulation: stock 3, sale 10 → final stock -7.
- **Root area:** `InventoryService::applyMovement()` stock policy; product/company setting precedence.
- **Required outcome:** Sale fails without partial stock or ledger changes unless the company explicitly allows negative stock.
- **Tests:** Service-level and HTTP sale; company policy true/false; product override; concurrent-sale fixture.

## P1 — Required for operational completeness

### 2. Reject or explicitly handle zero production cost

- **Evidence:** WH-028 simulation: zero cost posts 5 units at unit cost 0.
- **Required outcome:** Define zero-cost policy; never silently value stock at zero.
- **Tests:** Zero, negative, missing, invalid decimal, and valid small costs.

### 3. Cost opening stock through Inventory

- **Evidence:** `CostingTest` opening-stock path leaves average cost unavailable.
- **Required outcome:** Opening cost enters the existing valuation policy or the quantity is explicitly flagged uncosted.
- **Tests:** Opening stock with cost, without cost, mixed with a later purchase, sale/COGS.

### 4. Clarify purchase-price unit semantics

- **Evidence:** Product form “Your Cost” vs per-pack `default_purchase_cost` / `last_purchase_cost`.
- **Required outcome:** Product UI states the unit and server behavior is explicit. Avoid silently changing legacy rows.
- **Tests:** Product create/edit with pack factor; purchase and sale valuation parity.

### 5. Add production information to product management

- **Evidence:** No production tab/action in `ProductDetails.tsx`; production is only under Warehouse navigation.
- **Required outcome:** Product-scoped production summary/history and “create production” link to the existing workflow, gated by existing capabilities/permissions.
- **Tests:** Inertia props, permission visibility, product filter, company isolation.

### 6. Add optional company-scoped production price automation

- **Evidence:** WH-032: setting/behavior absent.
- **Required outcome:** Default false; update only after successful commit; use normalized stock-unit cost; no historical retroactive changes; no unsafe reversal rollback.
- **Tests:** Enabled/disabled, duplicate, failed transaction, unit conversion, manual price edit, reversal.

### 7. Repair report contracts

- **Evidence:** eight baseline failures including inventory report keys and dashboard shape.
- **Required outcome:** Reports agree with actual inventory/dashboard data; keep the original tests as evidence rather than weakening them.

## P2 — Usability and reliability

- Fix Retail quick-adjust decimal truncation and add idempotency; do not regress Warehouse unit-aware adjustments.
- Show current stock, production cost, average cost, and purchase price with explicit units on product management.
- Add stock-count-to-delta support if operators need physical counts.
- Add low-stock/reorder alerting using existing thresholds.
- Add product-level production history filters and links.
- Add explicit empty states for first-time Warehouse setup.

## P3 — Deferred / not needed now

- BOM and raw-material consumption.
- WIP, stages, yield/wastage, scheduling, machines, MRP.
- Lot/serial/expiry tracking.
- Bin/location management and multiple warehouses.
- Stock reservations.
- Staged/partial receiving and purchase-order approvals.
- Transfers and wholesale-specific price lists, until the business model requires them.

## Suggested execution order

1. P0 stock guard + regression tests.
2. P1 zero-cost and opening-stock valuation.
3. P1 purchase-price semantics and reporting contracts.
4. P1/P2 product production surface and optional automation.
5. P2 UX and Retail quick-adjust.

Do not begin another Warehouse milestone until the P0/P1 items are reviewed.
