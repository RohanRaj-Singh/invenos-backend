# Transfer Database Design

## Tables

- `warehouse_transfers` — dual-company header, status, transfer number, dispatch/ready/cancel timestamps, short-close reason.
- `warehouse_transfer_items` — source product snapshot, destination mapping, source quantities, cumulative received/damaged/missing/rejected/resolved quantities, transfer cost and destination-unit conversion snapshots.
- `warehouse_transfer_receipts` — append-only receipt headers with unique receipt key per transfer.
- `warehouse_transfer_receipt_items` — good/damaged/missing/rejected quantities, destination quantity/cost, destination Inventory transaction reference, optional pricing actions.
- `warehouse_transfer_cancellations` — append-only cancellation header with actor, reason and idempotency key.
- `warehouse_transfer_cancellation_items` — cancelled quantity, original transfer cost and source Inventory transaction reference.
- `warehouse_transfer_discrepancies` — owned discrepancy quantity, type, status, resolution, reason, resolver and Inventory reference.
- `company_notifications` — company/user-scoped in-app inbox with unique event key.

## Inventory changes

`inventory_transactions` gains:

- type values `transfer-out`, `transfer-in`, `transfer-cancel`;
- nullable `transfer_id`, `transfer_item_id`, `transfer_receipt_id` references.

## Constraints

- Transfer number unique per source company.
- Transfer idempotency key unique per source company.
- Receipt key unique per transfer.
- Cancellation key unique per transfer.
- Discrepancy and notification unique keys prevent duplicate retries.
- All quantities are non-negative except actual Inventory movement direction.
- No transfer JSON payload stores lifecycle quantities.
