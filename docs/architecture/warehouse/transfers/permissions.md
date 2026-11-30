# Transfer Permissions and Capabilities

## Capabilities

- `warehouse.transfers` — source-side transfer management. Depends on `warehouse.core`; available to the Warehouse profile.
- `warehouse.transfers.receive` — incoming shipment receiving. Depends on inventory/products/contacts; available to Retail and Warehouse profiles.

This split means enabling receiving for Retail does not expose Warehouse creation or dispatch capability.

## Permissions

Existing permission names are reused:

- `warehouse.transfers.view`
- `warehouse.transfers.create`
- `warehouse.transfers.dispatch`
- `warehouse.transfers.receive`
- `warehouse.transfers.cancel`
- `warehouse.transfers.reverse`

## Enforcement

- Shared view/receive routes require `warehouse.transfers.receive` capability.
- Source create/ready/dispatch/cancel routes require both `warehouse.core` and `warehouse.transfers`.
- Services independently check active source/destination company context, source Warehouse business type, destination Retail company, organization equality, company membership and action permission.
- No new role was introduced.
- Frontend visibility is advisory; backend checks remain authoritative.
