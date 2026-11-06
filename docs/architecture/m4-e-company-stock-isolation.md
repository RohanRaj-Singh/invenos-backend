# Invenos M4-E — Company Stock and Cost Isolation

**Status:** Implemented  
**Scope:** Move inventory quantity, uncosted quantity, average/last cost, and stock status to `company_product_stock`; make product lists, detail pages, pickers, reports, and writes company-aware.  
**Not implemented in M4-E:** frontend stale-data prevention (M4-F) and final command/audit/SKU cleanup (M4-G).

---

## 1. Source of Truth

`company_product_stock` is now the authoritative stock record for a company:

- `stock_quantity`
- `uncosted_qty`
- `average_cost`
- `last_purchase_cost`
- `status`

`products.stock_quantity`, `products.uncosted_qty`, `products.average_cost`,
`products.last_purchase_cost`, and `products.status` remain as a compatibility mirror
for the active company. They are kept in sync by a `Product` model hook, but
operational reads use the company stock row.

A company that has never used a product sees zero stock until its first adjustment,
purchase, sale, or opening-stock creation creates its row.

---

## 2. CompanyStockService

`App\Domains\Inventory\Services\CompanyStockService` provides:

- `join()` — left join `company_product_stock` for a product query using the active company.
- `find()` / `getOrCreate()` — company stock lookup and row creation.
- `hydrate()` — load company stock values onto a product before a stock-aware write.
- `overlay()` / `overlayMany()` — read-only company stock values for product responses.
- `syncFromProduct()` — mirror a hydrated product into the active company's stock row.
- `statusFor()` — status thresholds.

`Product` has a `companyStockHydrated` flag. The saved hook mirrors stock fields only
when a stock-aware write path hydrated the model or the stock fields changed directly.
Unrelated product edits (archive, category, packaging) do not overwrite company stock.

---

## 3. Write Paths

Company stock is applied through the existing compatibility bridge:

- `InventoryService::applyMovement()` hydrates the company stock row before checking
  and mutating stock, then mirrors the result.
- `SaleService` hydrates before consuming uncosted stock and resolving cost.
- `PurchaseService` hydrates before weighted-average/last-cost updates.
- `ProductService::create()` creates the active company stock row through the product
  created hook; `update()` and `restore()` hydrate first.
- Legacy `SaleReturnService` / `PurchaseReturnService` hydrate before direct stock changes.
- `ReturnService` continues to use `InventoryService` for all stock movements.
- `CostResolver` resolves average/last cost from company stock and scopes its latest
  purchase-line fallback to the active company.

`products` scalar writes from older code remain compatible because the saved hook mirrors
them into the active company's stock row.

---

## 4. Read Paths

Company stock overlays were added to:

- `ProductService::search()` / `get()` — product lists, detail, edit, and POS/clinic pickers.
- `SaleController::create()` and `PurchaseController::create()` — picker product payloads.
- `InventoryService::search()` — list filtering and sorting by company stock.
- `InventoryService::getOverview()` / `getLowStock()` / `getValuation()`.
- `InventoryReportService` — stock report, stock summary, low stock, valuation, and page rows.
- `ProductReportService::timeline()`.
- `FinancialReportService` — inventory value now aggregates `company_product_stock`.
- `DayBookReportService` — negative/low stock health indicators.

---

## 5. Commands and Reset

- `stock:reconcile` now compares `company_product_stock` against company-scoped
  `inventory_transactions`, with an optional `--company=` filter.
- `invenos:reset-data --keep-products` also resets company stock rows.

---

## 6. Tests

Added `tests/Feature/Company/CompanyStockIsolationTest.php`:

- Two companies share one organization product.
- Company A adjusts stock to 20; Company B adjusts to 4.
- Each company sees only its own stock and status in inventory, product detail, and the
  stock report.
- Both company stock rows are asserted independently.

Existing costing tests continue to pass, including opening-stock/cost blending and
uncosted-first sale consumption.

### Full suite

```
330 passed / 13 failed
```

The 13 failures are the same pre-existing failures recorded through M4-A–M4-D.

---

## 7. Remaining Work

| Phase | Remaining work |
| --- | --- |
| M4-F | Frontend company context and stale-data prevention on company switch |
| M4-G | Backfill legacy audit organization ids, resolve legacy product SKU duplicates, command company context, integrity checks, final isolation regression |
