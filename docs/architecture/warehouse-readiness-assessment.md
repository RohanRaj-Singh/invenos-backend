# Warehouse Readiness Assessment

**Status:** Readiness assessment; Warehouse is not implemented. Stabilization work is documented in `stabilization-final-verification.md`.

## 1. Verdict

The P0/P1 blockers identified in the original assessment have been remediated: live pages use backend data, the retired transaction engine is guarded, inventory owns stock writes, capabilities are registered and navigation is registry-driven. Warehouse may begin after the accepted P2 reporting/model-boundary review is scheduled.

## 2. Operation-by-operation assessment

| Warehouse operation | Reusable today | Required new work | Main risks |
|---|---|---|---|
| Warehouse business profile | Company, permissions, settings | Capability registry, business-profile defaults, module manifest | Hardcoded roles/navigation |
| Wholesale pricing | Selling units, company selling prices, sales line pricing | Price lists/wholesale tiers and customer-level resolution | Pricing currently resolved in SaleService; no capability boundary |
| Receiving purchased stock with additional costs | PurchaseService, InventoryService, purchase items | Landed-cost allocation, receiving states, cost components | PurchaseService currently writes product costs directly |
| Simple production entries with cost breakdown | Products, inventory movement primitives | Production tables, component consumption, cost roll-up, output receipt | No production domain or event boundary |
| Wholesale sale using Sales | SaleService, products, contacts, payments | Wholesale price/capability gating | Sales service assumes retail defaults |
| Inter-business stock transfers | Company stock, inventory transactions | Transfer header/lines, in-transit state, source/destination ownership rules | No transfer domain; company stock is separate per company |
| Incoming stock notifications | Audit/settings | After-commit domain events, notification listeners | No server event/listener layer |
| Destination receiving confirmation | Inventory movement primitives | Transfer receipt state machine, discrepancy handling | Must not create stock twice |
| Transfer history/reporting | Report services, inventory ledger | Extension report registrations/read models | Reports query tables directly |

## 3. Existing reusable assets

- Company/organization scoping and global scopes.
- `company_product_stock` per-company stock isolation.
- `InventoryService` stock movement primitives.
- `SaleService` checkout, discounts, attribution and idempotency.
- `PurchaseService` supplier bills and product receiving.
- `CashLedgerService` idempotent cash rows.
- Report service structure and CSV/export infrastructure.
- Lifecycle and audit infrastructure.
- Commission and return orchestration.

## 4. Required architectural work before Warehouse

1. Remove live mock data and make backend state authoritative.
2. Resolve the `TransactionEngine` conflict.
3. Establish Inventory as the sole stock writer.
4. Add capability/module registration and defaults.
5. Add a typed navigation/report registry.
6. Add after-commit notifications without moving stock/cash out of transactions.
7. Define transfer/production extension tables and ownership.
8. Add architecture tests preventing core imports of Warehouse code.

## 5. Recommended Warehouse boundary

```text
Warehouse extension
  ├── warehouse locations
  ├── transfers / transfer receipts
  ├── production entries / components
  ├── receiving discrepancies
  └── warehouse reports

Shared services used
  ├── InventoryOperations (stock movement)
  ├── PurchaseOperations (supplier receiving)
  ├── SalesOperations (wholesale sale)
  ├── LedgerOperations (cash)
  └── Contacts/Products/Reports
```

Do not add warehouse-specific columns to core sales, purchases or inventory transactions unless the field is genuinely shared by all inventory models.

## 6. Conflict checklist

- [ ] Mock frontend stores removed from live pages.
- [ ] One canonical transaction path selected.
- [ ] Inventory owns stock writes.
- [ ] Capability registry and company overrides exist.
- [ ] Disabled modules hide routes/navigation without deleting history.
- [ ] Transfer/production tables are extension-owned.
- [ ] Notifications use after-commit events.
- [ ] Regression tests cover Company ERP without Warehouse.

**Readiness decision:** Proceed to Warehouse design only after the P0 phases are complete; otherwise Warehouse will inherit the current coupling.
