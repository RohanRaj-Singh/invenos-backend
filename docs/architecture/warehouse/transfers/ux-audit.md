# Warehouse/Retail Transfer UX Audit

**Scope:** browser-tested Warehouse dispatch and Retail receiving journeys, plus source review of routes, props, permissions and notification data.

## Findings

### Warehouse
- The transfer list was readable but did not show receiving progress or outstanding quantity.
- Creation used a large unfiltered product dropdown and did not summarize the transfer before saving.
- Draft → ready → dispatch required three separate visits after creation.
- The dashboard repeated transfer information in an oversized card.

### Retail
- Notification delivery worked: dispatch created real `company_notifications` rows and the bell exposed them. The gap was presentation and follow-through, not backend delivery.
- The retail detail reused the warehouse detail layout, so receiving looked like an inspection screen rather than an operational task.
- The item table compressed poorly on mobile.
- Full receipt required opening a form with four numeric fields per line even when nothing was wrong.
- Progress and outstanding quantity were not immediately obvious.

### Shared
- `/transfers` had no visible status filters.
- The warehouse transfer detail showed cost prominently before operational progress.
- The retail page used warehouse terminology such as “transfer” and “shipment” in the primary heading.

## Redesign

- Keep Retail under **Inventory → Receive Stock**; remove standalone top-level entry points.
- Split warehouse and retail detail components:
  - Warehouse: `warehouse/Transfers/Show`
  - Retail: `warehouse/Transfers/Receive`
- Add compact progress with dispatched/received/remaining to list and detail.
- Add status filters to the transfer list.
- Retail gets a one-click **Receive all** action when every product is mapped and no discrepancy is pending.
- Detailed receipt remains available as **Review & receive**.
- Product linking and discrepancy resolution are contextual, not primary actions.
- Remove the oversized warehouse dashboard transfer card; keep a normal navigation action.
- Show the retail dashboard shortcut only when stock is actually waiting.
