# Transfer Implementation

## Backend

- `TransferService` — draft creation, ready, dispatch, cancellation, summaries, source guards and post-commit notifications.
- `TransferReceiptService` — destination mapping, receiving, discrepancy creation/resolution, destination pricing and status reconciliation.
- `TransferNotificationService` — permission-filtered, deduplicated company notifications.
- `NotificationInboxService` — shared unread/recent inbox payload.
- `InventoryService` — `recordTransferOut`, `recordTransferIn`, `recordTransferCancel`.
- `TransferController` — source and shared transfer endpoints, destination product search.
- `NotificationController` — read and mark-all-read.

## Frontend

- `warehouse/Transfers/Index` — outgoing/incoming list and status summary.
- `warehouse/Transfers/Create` — source product, unit, quantity and cost entry.
- `warehouse/Transfers/Show` — ready/dispatch/dispatch snapshot, mapping, receive, cost review, discrepancy and cancellation history.
- `NotificationMenu` — inbox bell.
- Navigation — Warehouse Transfers child and Retail Incoming shipments entry.
- Dashboard — transfer summary cards for Warehouse and Retail.

## Transaction boundaries

- Draft/ready: database only, no stock.
- Dispatch: one transaction, source Inventory transfer-out per line, status/timestamp, after-commit notification.
- Receipt: one transaction, receipt headers/items, destination Inventory transfer-in for good quantity, discrepancy rows, status update, after-commit notification.
- Resolution: one transaction, discrepancy update, optional source/destination Inventory movement, status reconciliation, after-commit notification.
