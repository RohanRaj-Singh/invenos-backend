# W2 Implementation Plan

**Status:** Implemented in W2 (with documented limitations).

## Decision summary

- Keep `PurchaseService` canonical.
- Preserve immediate purchase receipt for Retail and Warehouse.
- Do not add staged/partial receiving or a second purchasing engine in W2.
- Add Warehouse dashboard, adjustment and report surfaces using shared Inventory/Purchasing/Reporting services.
- Add the minimum inventory audit fields needed for adjustments: `previous_balance` and `idempotency_key`.
- Defer landed-cost allocation and receiving-cost tables.

## Work items

| Work item | Owner | Status |
|---|---|---|
| W2.0 purchasing/inventory audit | Architecture | Complete |
| Immediate-receipt decision | Architecture | Complete |
| Warehouse dashboard | Warehouse UI + Inventory/Reports read services | Complete |
| Warehouse stock adjustment | Warehouse controller → InventoryService | Complete |
| Adjustment audit (previous/result/reason/user/reference) | Inventory | Complete |
| Adjustment request idempotency | Inventory + Warehouse | Complete |
| Inventory history on dashboard | InventoryService | Complete |
| Warehouse reports | InventoryReportService read model | Complete |
| Warehouse navigation | Frontend navigation registry | Complete |
| Additional/landed cost allocation | Purchasing/Inventory | Deferred |
| Staged/partial receiving | Purchasing/Inventory | Deferred |
| Production, transfers, wholesale | Later milestones | Out of scope |

## Boundary rules

```text
Purchasing owns purchase documents.
Inventory owns stock, stock transactions and valuation.
Ledger owns financial posting.
Warehouse coordinates its workflows through those shared services.
```

No Warehouse controller writes `products.stock_quantity`, `company_product_stock`, `inventory_transactions`, sales, purchases or financial transactions directly.

## Verification plan

- Warehouse dashboard is backend-driven and company-scoped.
- Warehouse adjustment creates an Inventory transaction with previous and resulting balances.
- Cross-company product IDs are rejected.
- Retail company cannot access Warehouse routes.
- Salesman without `warehouse.view` is forbidden.
- Disabled `warehouse.core` returns 404.
- Warehouse reports are scoped and read-only.
- Existing Retail purchase/inventory tests remain green.
- TypeScript and production build pass.
- Full backend suite preserves the eight documented baseline failures.
