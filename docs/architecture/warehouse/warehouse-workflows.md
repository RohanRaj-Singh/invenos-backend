# Warehouse Workflows

**Status:** W3 implemented lightweight finished-stock production. The W4 transfer and wholesale flows below remain design-only.

## 1. Shared rules

- All operational records are company-scoped.
- All stock changes go through Inventory.
- Purchases use `PurchaseService`; sales use `SaleService`; returns use `ReturnService`; cash uses `CashLedgerService`.
- Stock, cash, balances and status changes are synchronous in one database transaction.
- After-commit events may notify or invalidate caches, but never carry the only record of stock/cash.
- Any cross-company action must authorize both source and destination company membership.

## 2. Supplier purchasing and stock receiving

### 2.1 Current behavior

`PurchaseService::create()` validates supplier and products, creates the bill and items, updates Inventory cost, and immediately calls `InventoryService::recordPurchase()` for every line. `purchase_bills.status` supports `received|pending`, but stock is received regardless of the status value. There is no separate receipt document or partial receiving.

Therefore Warehouse **must not** claim staged receiving until this is addressed.

### 2.2 Proposed W2 flow

**Option A — keep immediate receiving (smallest)**

1. Warehouse admin creates a purchase.
2. Supplier and company-owned products are validated.
3. Purchase item unit costs are recorded.
4. Optional additional receiving costs are allocated.
5. `PurchaseService` creates the bill and immediately receives stock through Inventory.
6. Ledger records the supplier payable and any initial payment.
7. Purchase status is `received`; no partial receipt is possible.

Suitable for a simple warehouse that always receives the full bill at creation.

**Option B — staged receiving (recommended if partial receiving is needed)**

1. Create a purchase with status `pending`.
2. Do not post stock at creation.
3. A receiving action receives selected quantities against purchase items.
4. Inventory receives only the accepted quantity.
5. Bill status becomes `partially_received` or `received`.
6. Supplier payable and payment can be posted at bill creation or receipt, depending on the approved accounting policy.

This requires a new receiving document or line-level received quantities. Do not overload the existing status without adding the actual quantity tracking.

### 2.3 Additional costs

The current `PurchaseService` has no landed-cost allocation. Recommended:

- Record cost rows (`freight`, `labour`, `packaging`, `other`).
- Allocate by line value, line quantity or equally.
- Recompute each item’s effective base unit cost.
- Ask Inventory to update weighted-average cost with the allocated cost.
- If the cost is paid to a third party, post a separate ledger event only when cash actually moves.
- If the cost was already included in the supplier unit cost, do not allocate it again.

### 2.4 Transaction boundary

```text
DB transaction:
  validate supplier/company/products
  create purchase bill + items
  create cost rows + allocations (if any)
  Inventory receive (with allocated base cost)
  Ledger payable + initial cash
  afterCommit: PurchaseReceived
```

Failure cases:

- Supplier from another company → reject.
- Product from another company/archived → reject.
- Negative/zero quantity or cost → reject.
- Allocation total exceeds the cost → reject.
- Stock posting fails → the whole transaction rolls back.
- Duplicate invoice reference for the company → reject.

## 3. Lightweight production entry

### 3.1 Scope

This is finished-stock production only. No BOM, raw-material consumption, WIP, manufacturing orders, stages, scheduling, machines or MRP.

### 3.2 Flow

1. Select a company-owned finished product.
2. Enter quantity produced.
3. Enter base production cost, packaging cost, labour cost and other cost.
4. Calculate total cost and unit cost.
5. Persist the entry with a cost breakdown.
6. Request Inventory to receive the finished quantity at the calculated unit cost.
7. Store the inventory transaction reference.
8. After commit, notify/invalidate dashboards.

Example:

```text
Product: Finished Shirt
Quantity: 100
Base: 20,000
Packaging: 2,000
Labour: 3,000
Total: 25,000
Unit cost: 250
```

### 3.3 Transaction boundary

```text
DB transaction:
  lock product
  validate company ownership and quantity > 0
  calculation check (total = components; unit = total / quantity)
  create production entry
  Inventory production receipt (new Inventory intent, not direct stock write)
  save inventory transaction reference
  afterCommit: ProductionPosted
```

### 3.4 Implemented unit policy

The production form accepts a supported product unit. `ProductQuantityService` converts it to the product's authoritative stock unit before production cost and Inventory posting. The entry stores the entered quantity/unit/factor plus the normalized stock quantity. Production cost per stock unit is total cost divided by the normalized quantity.

### 3.5 Implemented cost policy

Inventory receives the production unit cost through `InventoryOperations::receiveProduction()`. It uses the existing weighted-average policy; production does not create a second costing layer. Production never updates `last_purchase_cost` or `default_purchase_cost`. Cash expenses for labour/utilities remain normal Expenses and are not created by the production entry.

### 3.6 Implemented reversal policy

A posted production entry can be reversed only while there are no later inventory movements for the product and the remaining company stock covers the produced quantity. Inventory restores the stored pre-production average cost and uncosted quantity, writes a `production-reversal` movement, and the production entry remains with `status = reversed`, actor, reason and timestamps.

This is conservative because stock has no lot identity. See `w3-production-lifecycle.md`.

### 3.7 Failure cases

- Product from another company, archived or not inventory-tracked → reject.
- Quantity zero/negative → reject.
- Cost components negative → reject.
- Client-supplied totals are ignored; server totals win.
- Duplicate submission key → return the existing entry, do not post stock twice.
- Reversal after a later sale/adjustment/purchase/return → reject with a validation message.
- Duplicate or unauthorized reversal → reject.

## 4. Wholesale sales

### 4.1 Scope

Reuse `SaleService` and the existing customer/payment/returns architecture. No second sales engine, order system or tier-pricing system.

### 4.2 Minimal pricing model

Recommended:

- `selling_units.wholesale_price` nullable.
- Fallback to `sale_price` when null.
- Resolve wholesale price only when the company has `warehouse.wholesale` and the sale source/channel is `wholesale`.
- Preserve existing manual price override authorization (`products.edit`) and discount limits.
- No customer-specific price lists or quantity tiers in this phase.

### 4.3 Flow

1. Warehouse user creates a wholesale sale.
2. Select customer (company-owned contact).
3. Select products and quantities.
4. SaleService resolves wholesale price or approved manual override.
5. Payment/discount validation uses the existing SaleService rules.
6. Stock is issued through Inventory.
7. Customer balance and cash ledger use the existing ledger paths.
8. Return workflow reuses `ReturnService`.

### 4.4 Transaction boundary

Reuse SaleService inside its existing DB transaction. The only new decision is price resolution before the sale items are written. Do not create a second inventory or ledger path.

### 4.5 Failure cases

- Customer from another company → reject.
- Product from another company/archived → reject.
- Wholesale capability disabled → reject the wholesale route.
- Price changed since page load → reject with refresh message.
- Insufficient stock and negative stock not allowed → reject.
- Checkout key reused with different cart → reject.

## 5. Inter-business stock transfers

### 5.1 Definition

A transfer moves stock from one Company to another Company. It is not a sale or purchase by default, and it must not create revenue, expense, commission or cash entries merely because stock moved.

The accounting treatment of legally separate businesses remains open. Internal same-organization movements are recommended as non-financial by default; cross-organization movements may require a separate transfer-price/settlement process.

### 5.2 State machine

```text
draft
  └── dispatch ──► dispatched
                     ├── partial receipt ──► partially_received
                     │                          ├── final receipt ──► received
                     │                          └── cancel/short close ──► cancelled/received
                     └── cancel before receipt ──► cancelled
received
  └── reversal only by compensating records
```

Statuses are `draft`, `dispatched`, `partially_received`, `received`, `cancelled`, `reversed`.

### 5.3 Dispatch flow

1. Source user selects destination company and products.
2. Validate:
   - source and destination are active, different companies;
   - user is active member of both (or has explicit source dispatch/destination receive permission);
   - source product belongs to source company;
   - destination product mapping exists or is allowed by policy;
   - quantity > 0.
3. Lock the transfer and lines.
4. Inventory removes the dispatched quantity from source stock through a new `transferOut` intent.
5. Create source inventory transactions linked to transfer/lines.
6. Set `dispatched`, dispatcher and timestamp.
7. After commit, notify destination users; do not create cash/sales entries.

### 5.4 Receiving flow

1. Destination sees pending transfers derived from status and destination company.
2. User opens transfer and reviews expected quantities.
3. User enters received, damaged and short quantities per line.
4. Validate:
   - user is active member of destination company;
   - transfer is dispatched/partially received;
   - receipt key is unique (duplicate prevention);
   - quantities do not exceed remaining expected quantities;
   - quantities are non-negative.
5. Lock transfer, lines and receipt.
6. Create receipt and receipt items.
7. Inventory adds only `quantity_received` to destination stock via `transferIn`.
8. Store destination inventory transaction IDs.
9. Update cumulative line/header status.
10. After commit, notify source; no financial posting by default.

### 5.5 Partial, shortage and damage

- A transfer can have multiple receipts.
- `quantity_received + quantity_damaged + quantity_short` cannot exceed expected.
- Damaged/short quantities do not enter available stock.
- Shortage closure requires an explicit action/reason; do not silently mark received.
- Over-receipt is rejected.
- Zero-quantity receipt lines are rejected/no-op.

### 5.6 Duplicate and idempotency

- Dispatch uses a transfer idempotency key and locks the transfer.
- Receipt uses `(transfer_id, receipt_key)` uniqueness plus transaction lock.
- A retry with the same receipt key returns the existing receipt; it never adds stock twice.
- Do not rely on a client redirect alone.

### 5.7 Cancellation and reversal

- `draft`: cancel with no stock effect.
- `dispatched` with no receipts: cancel/reverse by returning dispatched stock to source through Inventory.
- `partially_received`: cancellation is not a simple reversal; require explicit short-close or compensating return. Keep the record.
- `received`: reverse only through compensating inventory movements and audit records; never delete the transfer.
- Permissions: source dispatch/cancel and destination receive; reversal requires admin-level permission.

### 5.8 Notifications

- Destination dashboard badge is derived from open transfers for the active destination company.
- Optional per-user seen state can be added later; not required for W4.
- Notification events are after commit and idempotent; they are not the stock record.

### 5.9 Transaction boundaries

```text
Dispatch:
  DB transaction:
    lock transfer + lines
    validate source/destination access + stock
    Inventory transferOut per line
    create inventory transactions
    mark dispatched
    afterCommit: TransferDispatched

Receive:
  DB transaction:
    lock transfer + lines + receipt
    validate destination access + idempotency + remaining quantities
    create receipt + receipt items
    Inventory transferIn per received line
    update cumulative quantities/status
    afterCommit: TransferReceived / TransferPartiallyReceived
```
