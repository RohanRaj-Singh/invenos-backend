# Product Import & Export

**Status:** Implemented  
**Date:** 2026-11-17  
**Scope:** Company product import (catalog + spreadsheet), CSV export, and inventory filter semantics.

---

## 1. Two import entry points

There are exactly two ways a company adds products, and they are different operations:

| Entry point | Button | Route | Effect |
| --- | --- | --- | --- |
| Shared catalog adoption | **Import Product** | `GET /inventory/catalog` | Associates existing organization products with this company. Nothing is created. |
| Spreadsheet upload | **Import from file** | `GET /inventory/import` | Creates **new** organization products and adopts them into this company. |
| Manual creation | **New Product** | `GET /inventory/add` | Creates one product with the full form. |

Catalog adoption is documented in `company-product-adoption.md`; this document covers the spreadsheet workflow and export.

---

## 2. Supported formats

| Format | Read | Write |
| --- | --- | --- |
| `.xlsx` | yes | yes (`ExportService::excel`) |
| `.xls` | yes | n/a |
| `.csv` | yes | yes (`ExportService::csv`) |

Reading uses `PhpOffice\PhpSpreadsheet` (`IOFactory`-compatible readers). The dependency is required for both the import wizard and the previously-broken XLSX report export.

Limits, enforced server-side before parsing:

- 10 MB maximum file size.
- 5,000 data rows maximum (`ProductSpreadsheetService::MAX_ROWS`).
- Blank rows are ignored.

---

## 3. The wizard

Six steps, each a real route. The uploaded file and parser state live in the **session** under a UUID token — there is no import database table.

```
GET  /inventory/import                     Step 1 — Upload
POST /inventory/import/upload              validate + store, redirect to preview
GET  /inventory/import/{token}/preview     Step 2 — totals
GET  /inventory/import/{token}/mapping     Step 3 — column mapping
POST /inventory/import/{token}/mapping     save mapping
GET  /inventory/import/{token}/validate    Step 4 — per-row errors
POST /inventory/import/{token}/confirm     Step 5 — import
GET  /inventory/import/{token}/result      Step 6 — results
```

All wizard routes require `organization.catalog.manage` (creating products is catalog governance) inside `company.required`, so the active company is always present.

Unknown or expired tokens return a validation error asking the operator to upload again; they never 500.

### Step 1 — Upload
Validates extension (`xlsx|xls|csv`), MIME type and size. Shows the filename and size once chosen. Links the import template.

### Step 2 — Preview
Shows rows, ready, needs-fixes and duplicates. States plainly that nothing has been imported yet.

### Step 3 — Mapping
One select per importable field, pre-filled by auto-detection against common header aliases (`Product Name`, `SKU`, `Purchase Price`, …). Required fields are marked. Two fields pointing at the same column and missing `name`/`sku` block the step.

### Step 4 — Validate
Lists only rows with errors or warnings, each toggleable to skip. Rows with blocking errors cannot be imported regardless. Warnings include "SKU already exists and will be skipped".

### Step 5 — Confirm
Re-validates **server-side**. The client's skip list is advisory only; the server decides what is importable.

### Step 6 — Result
Imported / skipped / failed counts plus a per-row message list.

---

## 4. Importable fields

Taken from the real `products` schema and `ProductService::create()`. Nothing invented.

| Field | Required | Notes |
| --- | --- | --- |
| Name | yes | `products.name` |
| SKU | yes | `products.sku`, unique per organization |
| Barcode | no | skipped if already used |
| Category | no | matched by name within the organization, created if missing |
| Description | no | |
| Base Unit | no | matched against `ProductUnitService` options, defaults to `piece` |
| Selling Price | no | becomes the default selling unit's `sale_price` |
| Purchase Price | no | `products.default_purchase_cost` |
| Opening Stock | no | `products.stock_quantity`; records an opening movement like manual creation |
| Low Stock Threshold | no | defaults to 10 |
| Track Inventory | no | `1/0/yes/no/true/false`, defaults to yes |
| Supplier | no | |
| Location | no | |

---

## 5. Validation and duplicate handling

- `name` and `sku` blank → row invalid, counted in `missing_required`.
- Numeric fields must be numeric and non-negative.
- SKU duplicate **inside the file** → the later row is rejected.
- SKU or barcode that **already exists in the organization** → row skipped with a message.
- Import **never updates** an existing product. There is no update/overwrite mode.

Import writes go through the existing `ProductService::create()`, so selling units, packaging, opening stock movement, status calculation and the adopt-into-active-company hook behave exactly as manual creation. **Only valid, non-skipped rows become products**; partial success is expected and reported.

Because creation happens inside the active company context, imported products are adopted by **that company only**. A sibling company does not see them until it adopts or imports them itself.

---

## 6. Export

`GET /inventory/export.csv` — gated on `company.permission:products,edit`.

Reuses `InventoryService::search()` with the current filters, so the file matches what is on screen:

`search`, `status`, `category_id`, `archived`, `availability`, plus optional `ids[]` for "export selected".

Columns: SKU, Name, Category, Base Unit, Stock, Stock Status, Purchase Cost, Selling Price, Barcode, Track Inventory.

Isolation: the query is company-scoped, so unadopted products and other companies' products never appear. A crafted `ids[]` from another company resolves to nothing.

`GET /inventory/import-template.csv` returns the canonical header row (the same field labels as `ProductSpreadsheetService::FIELDS`).

Export lives on the Inventory page rather than the platform `/utilities` menu because Utilities is platform-admin-only and runs outside company context, where a company-scoped export could leak.

---

## 7. Inventory filters

Two independent dimensions, never conflated:

**Stock status** — quantity, from `company_product_stock.status`:

| Value | Meaning |
| --- | --- |
| `all` | no stock filter |
| `in-stock` | above low-stock threshold |
| `low-stock` | at or below threshold |
| `out-of-stock` | zero or less |
| `not-tracked` | `products.track_inventory = false` |

**Product status** — adoption/availability of the product for this company (`active`, `inactive`, `all`). An inactive product is not necessarily out of stock, and the UI never maps one onto the other.

Advanced filters hold category, archive, and the page-scoped completeness check. All filtering is server-side; pagination totals follow the filtered set.

---

## 8. Authorization

| Action | Requirement |
| --- | --- |
| View inventory, catalog picker | `inventory.view` |
| Import from catalog, export | `products.edit` |
| Spreadsheet import wizard | `organization.catalog.manage` |
| Create products | `organization.catalog.manage` |

Frontend visibility merely reflects these; the backend is authoritative.
