# Transfer Lifecycle

```text
sent  ──────────────►  confirmed
  │
  └── reversed ─────►  cancelled
```

There is one sending action and one confirmation.

## Rules

- Sending creates the transfer, deducts source stock, and adds stock to the
  destination company in the same database transaction.
- A destination product is matched by SKU, or created in the receiving company
  when it does not exist.
- The destination receives one notification: stock was received, confirm it.
- Confirming marks the transfer `confirmed` and notifies the source that the
  receiver saw the delivery.
- A transfer can be reversed before it is confirmed. Reversal restores the
  source stock at the original transfer cost and returns the destination stock.
- No draft, ready, in-transit, partial, damage or missing states exist.

## Idempotency

- `warehouse_transfers.idempotency_key` is unique per source company.
- Repeating a send with the same key returns the existing transfer.
- Inventory actions use deterministic idempotency keys:
  - `transfer-out:{transfer}:{item}`
  - `transfer-in:{transfer}:{item}`
  - `transfer-cancel:{transfer}:{item}`
