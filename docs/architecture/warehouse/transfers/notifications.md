# Transfer Notifications

There was no existing notification subsystem, so the transfer module adds the smallest company-scoped in-app inbox.

## Events

- Dispatch → destination users with transfer receive permission.
- Receipt/discrepancy/partial/completion → source users with transfer view permission.
- Short-close → source users with transfer view permission.

## Rules

- Rows are per company and per recipient user.
- Recipient selection happens at send time using active membership and effective permissions.
- Revoked/suspended members receive nothing.
- Events are scheduled with `DB::afterCommit`; notification failure never rolls back stock or duplicates movements.
- `(company_id, user_id, event_key)` is unique.
- Notification payload never contains another company’s data.
- The linked transfer is re-authorized by the normal route/service guard when opened.

The shared inbox exposes unread count and recent items through Inertia. The header bell marks items read and opens the linked transfer. Email and WhatsApp remain out of scope.
