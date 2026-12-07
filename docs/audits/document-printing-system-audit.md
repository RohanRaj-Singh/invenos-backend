# Invenos — Document & Printing Management System Audit

**Status:** Read-only audit. No source, migration, configuration or database changes were made.
**Date:** 2026-12-04
**Branch:** `variation/clothing-erp` · **HEAD:** `2eddb1c42624efa65ca667e60a1f7f80b4e4141e`
**Working tree:** Extensive uncommitted work (print system, POS milestones, contacts, payments) — all preserved. Untracked printing files: `app/Domains/Printing/`, `app/Models/PrintProfile.php`, `app/Http/Controllers/PrintSettingsController.php`, `resources/js/domain/printing/`, `resources/js/Pages/Company/Settings/Printing.tsx`, `tests/Feature/Printing/`, eight `resources/views/documents/**` templates.
**Method:** Source inspection of every file named in the brief, full route listing, call-path tracing of every print/share/download action, and **actual PDF generation** from existing development-DB records (sale 9, purchase 1, payment 13) with in-memory synthesized paper contexts. No database rows were created or modified; PDFs were written to a session scratchpad and inspected at the byte level (MediaBox, page count, image XObjects).

---

## 1. Executive summary

The registered foundation (formats, document types, layouts, profiles, validated config, company-scoped resolution) is real and consistent. Six of six registered document types have rendering endpoints, and paper dimensions verified correct in generated PDFs for A4, A5, Letter, 80 mm, 58 mm and custom sizes.

The audit found **one P1 defect that invalidates a headline feature**, one systemic thermal-estimation weakness, and a cluster of P2 inconsistencies — the most important being that **the preview and the PDF are two different renderers that agree on configuration but not on output**, and that **legacy company settings (custom titles, header/footer/terms text, signature preferences) are silently dropped by the new pipeline**.

No P0 (cross-company leakage or wrong-financial-value) issues were found. Historical financial values are read exclusively from transaction snapshot columns.

---

## 2. The actual rendering pipeline (as found)

```
Transaction (Eloquent, snapshot columns: product_name, packaging_name,
             packaging_quantity, unit_price, discount_pct, discount_amount, total)
  → Controller (authorization via company-scoped findOrFail / forCompany)
  → DocumentRenderService::resolve(company, documentType, profileId, ?draft)
        ├─ PrintProfileService::resolve()          (default → most recent → synthesized)
        ├─ legacy `receipt` settings overlay        (visibility keys only)
        ├─ profile.config overlay                   (visibility/branding/text)
        ├─ draft overlay                            (settings preview only)
        └─ PaperFormats::resolveFor(profile)        (mm dimensions)
  → Renderer:
        ├─ PDF:   PdfRenderer::render(view, data, context, single)
        │           └─ PdfPaper::fromContext() → setPaper([0,0,wPt,hPt])
        │           └─ thermal: estimate height → render → page_count>1 → grow ×1.4 (≤4 retries)
        └─ React: Inertia `document` prop → PrintLayout (@page rule, mm width)
                   → BusinessHeader / InvoiceItemsTable / InvoiceTotals / InvoiceFooter
  → Output: streamed PDF download, or browser print dialog
```

**Bypass points found** (details in §8): POS purchase-success dialog `window.print()` and both return-detail pages printed raw screens (fixed during earlier phases of this working tree — reclassified in §8), `ExpenseDetail` still screen-prints, all report screens other than Stock Print screen-print.

**Single point of resolution holds.** Every PDF endpoint and every React print page receives its context from `DocumentRenderService`; no renderer resolves a profile itself. Verified by call-path trace of all 10 endpoints in §7.

---

## 3. Paper-format capability matrix

Physical output verified by generating PDFs and reading MediaBox from the bytes (1 mm = 72/25.4 pt).

| Format | Registered | In settings | In editor | Type-compatible | HTML renderer | PDF renderer | Preview | Correct dimensions | Output verified |
|---|---|---|---|---|---|---|---|---|---|
| A4 (210×297) | ✔ | ✔ | ✔ | sale-invoice, sale-return, purchase-bill, purchase-return, payment-receipt | ✔ | ✔ | ✔ | ✔ 595.276×841.89 pt | **✔ measured** |
| A5 (148×210) | ✔ | ✔ | ✔ | same sheet types | ✔ | ✔ | ✔ | ✔ 419.528×595.276 pt | **✔ measured** |
| Letter (215.9×279.4) | ✔ | ✔ | ✔ | same sheet types | ✔ | ✔ | ✔ | ✔ 612×792 pt | **✔ measured** |
| 80 mm thermal | ✔ | ✔ | ✔ | pos-receipt, payment-receipt | ✔ (roll styling) | ✔ | partial (see §5) | ✔ 226.772 pt wide | **✔ measured** |
| 58 mm thermal | ✔ | ✔ | ✔ | pos-receipt, payment-receipt | ✔ (roll styling) | ✔ | partial (see §5) | ✔ 164.409 pt wide | **✔ measured** |
| **2-inch thermal** | **✘** | ✘ | ✘ | — | — | — | — | — | — |
| **3-inch thermal** | **✘** | ✘ | ✘ | — | — | — | — | — | — |
| Custom (40–420 mm) | per-profile | ✔ | ✔ (all types) | **bypasses type rules** (see F-4) | ✔ | ✔ | ✔ | ✔ 340.157×566.929 pt (120×200) | **✔ measured** |

**2-inch / 3-inch question.** Market convention: “2-inch” printers take 58 mm stock, “3-inch” take 76–80 mm. They are **aliases by physical width, not distinct formats** — a 2-inch roll and a 58 mm roll are the same consumable. Recommendation: register `thermal-2in` (58 mm) and `thermal-3in` (80 mm) as alias entries that resolve to the existing widths, so businesses can name profiles after the paper they buy, without introducing a third width. A true 76 mm 3-inch variant would be a distinct format; do not silently map it to 80 mm.

**Unit consistency.** Registry, profiles, `@page` rules and inline preview widths are all millimetres; PDF conversion is a single constant (`PdfPaper::MM_TO_PT`). One inconsistency: `resources/views/documents/partials/styles.blade.php:38` declares `@page { margin: 22px 26px 28px; }` in **px**, and the thermal branch of the same file declares **no `@page` at all** (relying on the engine default). This is the only px/mm mixing in the pipeline.

---

## 4. Thermal rendering findings

Verified with generated PDFs, including synthesized 40-item and long-name receipts (models-shaped items, no DB writes):

| Probe | Result |
|---|---|
| 1-item receipt, 80 mm | 1 page, 92.5 mm tall |
| 1-item receipt, 58 mm | 1 page, **92.5 mm — identical to 80 mm** |
| 40-item receipt, 58 mm | 1 page, 484.4 mm — grow-loop produced correct height, no clipping, no page 2 |
| Ultra-long product name (120+ chars), 58 mm | 1 page, 92.5 mm — **height did not change despite wrapping** |
| Payment slip, 80 mm | 1 page, 86 mm fixed chrome only |

**F-1 (P2) — Thermal height estimation is content-blind.**
`app/Domains/Printing/PdfPaper.php` — `estimateThermalHeightMm(int $itemCount)` = `max(70, 86 + items × 6.5)`. It is independent of paper **width** and independent of **text wrapping**. Measured proof: 58 mm and 80 mm receipts for the same sale produce byte-identical page heights (`h58 === h80 → true`), and a receipt whose product name wraps to ~4 lines produces the same height as a one-line one.
*Consequence:* no clipping today only because `PdfRenderer` re-renders up to 4× taller when the layout spills (`pageCount > 1`). The estimate wastes that safety net on every wrapped receipt, and a receipt whose wrapped content exceeds the estimate plus four growth steps would still clip (not observed; bounded risk).
*Affected:* pos-receipt, payment-receipt on all roll widths.
*Correction:* estimate per-line wrapped rows (character-width heuristic against roll width) or, more robustly, render once at a throwaway tall height and read back the used height from the canvas before the final render.

**F-2 (P2) — Thermal preview does not show the thermal template.**
The workspace preview (`resources/js/Pages/Company/Settings/Printing.tsx`, `PreviewDocument`) renders pos-receipt with the generic `InvoiceItemsTable`/`InvoiceTotals` components squeezed to roll width, while the actual PDF uses the dedicated single-column `documents/thermal-receipt.blade.php` (`t-receipt` markup, dashed rules, centered brand). Same configuration, materially different output. Payment receipts were given a dedicated `PaymentPreviewBody` this working tree; POS receipts were not.
*Correction:* add a receipt-shaped preview body mirroring the Blade structure.

**Verified working:** variable height via the grow loop (484.4 mm receipt, 1 page); no unnecessary page breaks (thermal never paginates — single-page enforced); no horizontal clipping observed ( DomPDF wraps with `word-wrap: break-word` on `.t-item-name`); totals and footer present on all thermal probes.

---

## 5. Preview experience findings

| Document type | Preview exists | Faithful to PDF | Notes |
|---|---|---|---|
| Sales Invoice | ✔ live (fetch-based, debounced) | Partial — React components vs Blade template | Same config; different typography |
| POS Receipt | ✔ | **No** — invoice-style table, not thermal template (F-2) | Roll width/look correct |
| Purchase Bill | ✔ | Partial | Same as invoice |
| Sales Return | ✔ | Partial | Sample data correct |
| Purchase Return | ✔ | Partial | **See F-3 — wrong real data possible** |
| Payment Receipt | ✔ | Yes (dedicated `PaymentPreviewBody`) | Matches `thermal-payment-receipt` / `payment-body` shapes |

**F-3 (P2) — “Latest real” preview can show the wrong return.**
`app/Http/Controllers/PrintSettingsController.php` — `latestTransaction()` matches `'sale-return', 'purchase-return' => ReturnModel::forCompany(...)->latest('id')->first()`. The return’s `type` column is ignored, so a company whose most recent return is a SALE return sees it under the **Purchase Return** preview, with supplier labels and purchase wording over sale data.
*Correction:* filter `where('type', 'PURCHASE')` for purchase-return.

**F-5 (P2) — Logo size/alignment settings affect preview but not PDF.**
Profile schema `branding.logo_width_mm` (default 34) and `branding.logo_align` are consumed by the React `BusinessHeader` (`style={{ width: mm }}`, alignment class) but the Blade templates hardcode `max-height: 40pt; max-width: 100pt` with the logo always left (`sale-invoice-body.blade.php:15`, `purchase-bill-body.blade.php`, `payment-body`, `return-body`). A business that sets a 50 mm centred logo sees it in the browser print and preview, and gets a small left logo in the PDF.
*Correction:* Blade should read `$document['config']['branding']`.

**F-6 (P3) — Preview page guides are approximate.** `guideCount` assumes ~1400 mm of content; guides mark page heights, not computed break positions.

**Nonfunctional-preview check:** every preview entry point works — initial auto-load, type switch, profile selector, eye-icon per profile, Sample/Latest-real toggle, debounced draft overlay. The original defect (Inertia partial reload against a JSON endpoint) was fixed earlier in this tree; re-verified by inspection of `loadPreview` (fetch + `flattenIntoParams`).

---

## 6. Configuration schema audit

Schema source: `PrintProfileService::configSchema()` / `visibilityDefaults()`. UI source: `VISIBILITY_SECTIONS` in `Printing.tsx` (all 33 visibility keys exposed — no orphan toggles). Renderers: Blade partials + React printing components.

| Setting | Schema | Validated | UI | Blade PDF | React print | In PDF output | Assessment |
|---|---|---|---|---|---|---|---|
| Business name | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ (visible in probes) | Complete |
| Logo file | ✔ (branding ref) | ✔ | ✔ (upload/crop) | ✔ | ✔ | **✘ — F-9, not embedded** | **P1** |
| Logo width/align | ✔ | ✔ | **✘** (§5 F-5/F-8) | **✘ hardcoded** | ✔ | ✘ | P2 |
| Address / phone / email / website | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | Complete |
| Tax registration (NTN) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ (when enabled) | Complete |
| Customer/supplier details | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | Complete |
| Transaction date / time | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | Complete |
| Document number | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | Complete |
| Cashier/salesperson | ✔ (`show_prepared_by`) | ✔ | ✔ | ✔ (created_by) | ✔ | ✔ | Complete |
| **SKU** | ✔ | ✔ | ✔ | ✔ (`product?->sku`) | ✔ | ✔ (when enabled) | Complete |
| **Barcode** | **✘** | — | — | — | — | — | Missing (old `show_item_barcode` dropped; no barcode anywhere in the printing domain) |
| Quantity + unit | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | Complete |
| Unit price / line discount | ✔ | ✔ | ✔ | ✔ (pct + flat) | ✔ | ✔ | Complete |
| **Transaction tax** | **✘** | — | — | — | — | — | Missing — and no `tax` column exists on sales/sale_items; cannot be rendered without model work |
| **Shipping charges** | **✘** | — | — | — | — | — | Missing — no backing field anywhere; do not invent |
| Notes (transaction) | ✔ via `show_terms` | ✔ | ✔ | ✔ | ✔ | ✔ | Complete |
| Custom header text | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | Complete — **but legacy company `header_text` is not carried (F-7)** |
| Custom footer text | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | Same as above |
| **Terms & conditions** | ✔ (`text.terms`) | ✔ | **✘ not editable** | ✔ | ✔ | ✔ | Schema+renderers yes; no UI input; legacy `terms_conditions` not mapped |
| Thank-you message | covered by `header_text` | ✔ | ✔ | ✔ | ✔ | ✔ | Complete |
| **Return policy / payment terms** | **✘** | — | — | — | — | — | Missing |
| Signature area | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ (thermal always suppressed) | Complete |
| Subtotal / discount / grand total | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ verified | Complete |
| Amount tendered / applied / change / advance | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ verified | Complete |
| Outstanding balance | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | Complete |
| Payment method / status | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | Complete |

**Settings that exist but do not affect output:**
- `pos.receipt_size` (`SettingService.php:66`, validated in `UpdateSettingsRequest.php:32`) — defined and validated, consumed by **nothing**. Dead setting.
- `resources/js/Pages/settings/Receipt.tsx` — the entire old receipt-settings page is **orphaned**: no route, no import (routes redirect `/settings/receipt` → `settings.index`).
- Legacy `receipt.paper_size`, `receipt.sale_title`, `receipt.purchase_title` — still editable in the live legacy UI (see F-10) and silently ignored by the new pipeline.

**F-7 (P2) — Legacy text and signature settings are dropped.**
`DocumentRenderService::overlayLegacyReceipt()` maps **only `show_*` visibility keys** from the company’s pre-profile `receipt` group. `sale_title`, `purchase_title`, `header_text`, `footer_text`, `terms_conditions`, `show_customer_signature`, `show_authorized_signature`, `show_received_by` are not mapped. A business that configured “Thank you for your business!” and a custom invoice title under the old system loses both on every new document (title falls back to `SALE INVOICE`). The visibility keys *do* carry over, which makes the loss partial and therefore harder to notice.
*Correction:* extend the overlay to map text keys (`header_text`, `footer_text`, `terms_conditions` → `text.*`) and the three signature toggles → `show_signatures`.

---

## 7. Integration matrix — every print action, traced

| Screen / action | Document type | Component | Endpoint | Profile resolved | Correct output | Legacy path |
|---|---|---|---|---|---|---|
| POS checkout → Receipt (print) | pos-receipt | `ReceiptDialog` | `/sales/{id}/receipt-pdf` | ✔ | ✔ thermal PDF | — |
| POS checkout → Share | sale-invoice | `ReceiptDialog` → `share-invoice.ts` | `/sales/{id}/pdf` | ✔ | ✔ | — |
| Sales list → bulk PDF | sale-invoice | `SalesList` | `/sales/bulk/pdf` | ✔ default (no `profile_id` param accepted) | ✔ | — |
| Sale detail → Print | sale-invoice | `SaleDetail` → `SalePrint` page | `/sales/{id}/print` (+`?profile_id`) | ✔ + selector | ✔ | — |
| Sale detail → Share/Download | sale-invoice | `DocumentActions` | `/sales/{id}/pdf` | ✔ | ✔ | — |
| Purchase Bill → success dialog Print | purchase-bill | `PurchaseBill` | `/purchases/{id}/pdf` | ✔ | ✔ | was `window.print()` — rewired in this tree |
| Purchase detail → Print | purchase-bill | `PurchaseDetail` → `PurchasePrint` | `/purchases/{id}/print` (+`?profile_id`) | ✔ + selector | ✔ | — |
| Purchases list → bulk PDF | purchase-bill | `PurchasesList` | `/purchases/bulk/pdf` | ✔ default | ✔ | — |
| Sale return detail → Print | sale-return | `SaleReturnDetail` | `/returns/{id}/pdf` | ✔ | ✔ | was `window.print()` — rewired |
| Purchase return detail → Print | purchase-return | `PurchaseReturnDetail` | `/returns/{id}/pdf` | ✔ | ✔ | was `window.print()` — rewired |
| Payments list → Print | payment-receipt | `PaymentsList` → `PaymentPrint` | `/payments/print/receipt/{id}` | ✔ | partial — **see F-11** | — |
| Payments → PDF | payment-receipt | **no UI consumer** | `/payments/{id}/pdf` | ✔ | ✔ endpoint; unreachable from UI | — |
| Expense detail → Print | — | `ExpenseDetail` | none | ✘ | ✘ raw screen print | **legacy, active** |
| All report screens (except Stock Print) | — | `ReportToolbar` | none | ✘ | screen print with report CSS, no document branding | legacy by design — see F-12 |
| Stock Report → Print | report (report-context) | `StockPrint` | `/reports/stock/print` | report context (A4, no profile) | ✔ | — |

**F-11 (P2) — Payment print page cannot hand over its own PDF.** `PaymentPrint.tsx` renders `DocumentActions` without `pdfUrl` and without `profiles`, so the Share menu degrades to WhatsApp text, “Download PDF” is absent, and there is no profile selector — while `/payments/{id}/pdf` exists and renders correctly (verified A4 + thermal 80 mm).

**F-12 (P3) — Report printing is outside the system.** Only Stock Print consumes a resolved context; the other eleven report screens use `window.print()` on CSS-styled pages. Consistent branding for reports would require either a report document type or a shared report header component. Not a regression — but it is the largest remaining group of “old” printing a user can touch.

---

## 8. Legacy, duplicate and unused implementations

| # | Item | File | Classification | Usage | Replacement / risk |
|---|---|---|---|---|---|
| L-1 | Legacy receipt settings UI (titles, paper_size, header/footer/terms, toggles) | `resources/js/Pages/Company/Settings/Category.tsx` (sales category) | **Legacy, actively used** | Reachable from the settings home; writes the `receipt` group | Superseded by profile editor; visibility keys still feed the compatibility overlay. **Risk:** two screens claim to control the same documents; paper_size and titles there are dead. Migrate its business-facing toggles into the profile editor, then remove. |
| L-2 | Old receipt settings page | `resources/js/Pages/settings/Receipt.tsx` | **Unused** | No route, no import | Delete after L-1 migration. Zero risk. |
| L-3 | `pos.receipt_size` setting | `SettingService.php:66`, `UpdateSettingsRequest.php:32` | **Dead** | Defined + validated, never read | Remove with L-1. |
| L-4 | Expense print | `ExpenseDetail.tsx` | **Legacy, actively used** | `window.print()` on detail screen | Requires an expense document type to fix; low traffic; leave until a document type exists. |
| L-5 | Report screens printing | 11 report pages via `ReportToolbar` | **Intentional legacy** | Screen print, report CSS | Keep unless report documents are productised (F-12). |
| L-6 | Duplicate currency formatting | `App\Support\Money` (Blade) vs `lib/format.ts` `formatCurrency` (React) | **Accepted duplication** | Both active | Two languages, same 2-decimal-fractional rule; keep in sync by test. Low risk. |
| L-7 | `BusinessHeader`-style branding blocks inside each Blade body partial | `sale-invoice-body` / `purchase-bill-body` / `return-body` / `payment-body` | **Duplicate** | Active | Four near-identical header blocks; a Blade `BusinessIdentity` partial would remove the drift risk that already produced F-5. |
| L-8 | `verify-phase3.php`, `inspect-docids.php`, `inspect-products.php` | repo root | **Unused debug scripts** | — | Out of printing scope; flagged for cleanup. |

**Authoritative inventory (retain):** `PaperFormats`, `DocumentTypes`, `Layouts`, `PrintProfile`, `PrintProfileService`, `DocumentRenderService`, `PdfRenderer`, `PdfPaper`, `PrintSettingsController`, `Company/Settings/Printing.tsx`, `domain/printing/context.ts`, `features/printing/components/*` (React), all 8 Blade document templates, `share-invoice.ts` + `DocumentActions` (single share path), `BrandingService` (company-scoped).

**Remove after migration:** L-1, L-2, L-3, L-8.

---

## 9. Actual PDF verification evidence

Generated from existing development-DB records (sale 9, purchase 1, payment 13) with in-memory paper contexts; no DB writes. Probes with 40 items and 120+ char names used synthetic line items shaped like models.

| Probe | Bytes | Pages | MediaBox (pt) | Expected | Verdict |
|---|---|---|---|---|---|
| Sale invoice A4 | 1,597,175 | 1 | 595.276 × 841.89 | 595.28 × 841.89 | ✔ |
| Sale invoice A5 | 1,597,184 | 1 | 419.528 × 595.276 | 419.53 × 595.28 | ✔ |
| Sale invoice Letter | 1,597,158 | 1 | 612 × 792 | 612 × 792 | ✔ |
| Sale invoice custom 120×200 | 1,597,163 | 1 | 340.157 × 566.929 | 340.16 × 566.93 | ✔ |
| POS receipt 80 mm | 1,596,077 | 1 | 226.772 × 262.205 | 226.77 wide | ✔ |
| POS receipt 58 mm | 1,596,074 | 1 | 164.409 × 262.205 | 164.41 wide | ✔ |
| POS receipt 58 mm, 40 items | — | 1 | height 1373.1 pt = **484.4 mm** | grows, no clip | ✔ |
| POS receipt 58 mm, long name | — | 1 | 262.205 (unchanged) | — | see F-1 |
| Purchase bill A4 | 1,597,158 | 1 | 595.276 × 841.89 | A4 | ✔ |
| Payment receipt A4 | 1,596,174 | 1 | 595.276 × 841.89 | A4 | ✔ |
| Payment slip 80 mm | 1,595,984 | 1 | 226.772 × 243.78 | roll | ✔ |
| Sales return A4 | — | — | — | — | **Blocked: no return records exist in the development database.** Verified only through feature-test fixtures (`AdditionalDocumentsPdfTest`), not from real data. |

**F-9 (P1) — The business logo is not embedded in any PDF.**
Company 1 has a real logo (`/storage/logos/logo-6b129345ab833.png`, file exists on disk, confirmed reachable at the HTTP document root). Rendering the sale invoice with that branding produced **zero `/Subtype /Image` objects** — with- and without-logo byte sizes differ by only 118 bytes (the URL string itself). Root cause: `vendor/barryvdh/laravel-dompdf/config/dompdf.php:270` → `'enable_remote' => false`, and the templates reference the logo by its **web URL** (`<img src="/storage/...">`), which DomPDF will not load as a local file.
*Affected:* all six document types, both layouts.
*Correction (recommended order):* resolve the stored logo URL to an absolute filesystem path at render time — `DocumentRenderService` should emit `business_logo_path` (via `Storage::disk('public')->path(...)`) alongside the URL, and the Blade templates should use it; alternatively emit a `data:` URI. Avoid flipping `enable_remote` — it widens SSRF surface for no benefit.
*Evidence of non-obviousness:* the feature suite asserts logo *visibility settings* in HTML, not image embedding, which is why 43 passing printing tests missed this.

---

## 10. Company isolation and historical data

- Profile resolution is company-scoped at the query: `PrintProfile::forCompany($company->id)->where('document_type', ...)->find($profileId)` (`PrintProfileService.php:165`) — a foreign `profile_id` is silently ignored (covered by `DocumentPdfOutputTest::test_a_profile_from_another_company_is_not_usable`).
- Branding is company-scoped (`CompanySettingService`), tested for cross-company leakage (`CompanyScopedBrandingTest`, `LogoCropTest::test_a_logo_from_another_company_is_not_replaced`).
- Document fetches go through globally-scoped models (`Sale`, `ReturnModel`, `FinancialTransaction` use `BelongsToCompany`); foreign ids 404 (verified for returns and payments).
- Historical prices: every template reads the transaction’s own snapshot columns (`unit_price`, `total`, `unit_cost`, `total_cost`); no template touches the product master for pricing. The only product reads are `sku` when `show_item_sku` is enabled — metadata, not a financial value. **No reconstruction risk found.**

---

## 11. Prioritized findings

| ID | Priority | Finding | Component | Correction | Dependencies |
|---|---|---|---|---|---|
| F-9 | **P1** | Logo never embedded in any PDF | `config/dompdf.php:270` + 4 Blade body partials using web URLs | Emit absolute path/data-URI in render context; use in templates | None |
| F-1 | P2 | Thermal height estimate ignores width and wrapping | `PdfPaper::estimateThermalHeightMm` | Wrap-aware estimate or measure-and-reflow | None |
| F-2 | P2 | POS receipt preview ≠ thermal PDF template | `Printing.tsx` PreviewDocument | Receipt-shaped preview body | None |
| F-3 | P2 | Purchase-return preview can show latest sale return | `PrintSettingsController::latestTransaction` | Filter by return type | None |
| F-4 | P2 | Custom paper bypasses per-type format rules | `PrintProfileService::validate` (`$formatId !== 'custom'` escape) | Validate custom width against the type’s roll/sheet class | None |
| F-5 | P2 | Profile logo size/align ignored by PDF | Blade body partials | Read `config.branding` in Blade | Pairs with F-9 |
| F-6 | P3 | Page guides approximate | `Printing.tsx` | Compute from rendered height | None |
| F-7 | P2 | Legacy titles/header/footer/terms/signature prefs dropped | `DocumentRenderService::overlayLegacyReceipt` | Map text + signature keys | None |
| F-8 | P2 | `branding.logo_*` and `text.terms` have no settings UI | `Printing.tsx` ProfileEditor | Add controls | F-5 |
| F-10 | P2 | Legacy receipt UI still live alongside profiles | `Category.tsx` sales category | Migrate toggles into profile editor; retire legacy section | L-1 |
| F-11 | P2 | Payment print page lacks pdfUrl/profiles | `PaymentPrint.tsx` | Pass `/payments/{id}/pdf` + payment profiles | None |
| F-13 | P2 | 2"/3" formats absent | `PaperFormats`, `DocumentTypes` | Register aliases (58 mm/80 mm) per §3 recommendation | None |
| F-14 | P2 | No barcode support in documents | schema + templates | Add `show_item_barcode` + column availability check | Product model field |
| F-15 | P3 | Transaction tax / shipping unsupported | model level | Model + schema + renderer work | Product decision |
| F-16 | P3 | px margins in Blade sheet styles; thermal has no `@page` | `partials/styles.blade.php` | Convert to mm; add roll `@page` | None |
| F-17 | P3 | Bulk endpoints ignore `profile_id` | `DocumentPdfController::scoped` callers | Accept + resolve param | None |
| F-18 | P3 | Expense + report printing outside the system | L-4, F-12 | Report/expense document types (optional) | Product decision |
| F-19 | P3 | Profile selector hidden on mobile | `DocumentActions.tsx` (`hidden sm:block`) | Responsive select | None |

**No P0 findings.** Cross-company isolation, profile scoping, document authorization and historical-value integrity all check out, with test evidence.

---

## 12. Recommended completion plan

Ordered by shared-component dependency, so each step removes a whole class of drift instead of patching screens. Nothing here creates a second pipeline; everything extends `app/Domains/Printing` + the two existing renderers.

**Stage 1 — Make output trustworthy (P1 + renderer truth)**
1. **Logo embedding (F-9):** add `business_logo_path` in `DocumentRenderService` (absolute path from `Storage`), use it in all four body partials; keep the URL for React. Add an image-embed assertion to the PDF output tests (byte-level `/Subtype /Image` check) so this can never silently regress.
2. **Blade branding config (F-5):** read `config.branding.logo_width_mm` / `logo_align` in the partials; extract one `documents/partials/business-identity.blade.php` shared by all four bodies (kills L-7 drift).
3. **Thermal estimate (F-1):** wrap-aware per-row estimate (rows = ceil(text-length ÷ chars-per-width) using roll width) or render-measure-reflow. Keep the grow loop as the safety net.

**Stage 2 — One configuration story (P2 schema/UI)**
4. Legacy carry-over (F-7): map text + signature keys in `overlayLegacyReceipt`; add a test that a company with legacy titles sees them in the resolved context.
5. Profile editor completeness (F-8): expose logo width/align and `text.terms`; add `show_item_barcode` (F-14) if the product table has the data.
6. Retire the legacy UI (F-10 / L-1–L-3): move any still-unique controls into the profile editor, delete `settings/Receipt.tsx`, drop `pos.receipt_size`.

**Stage 3 — Preview fidelity (P2)**
7. Receipt preview body (F-2) mirroring `thermal-receipt.blade.php`; return-type filter (F-3); accurate guides (F-6).

**Stage 4 — Format surface (P2)**
8. Register `thermal-2in`/`thermal-3in` aliases (F-13); close the custom-format compatibility hole (F-4).

**Stage 5 — Remaining integration (P2/P3)**
9. Payment print page pdfUrl + profiles (F-11); bulk `profile_id` (F-17); mobile selector (F-19).
10. Optional: report/expense document types (F-12, F-18) — a product decision, not a defect.

**Retain:** everything in `app/Domains/Printing`, both renderers, `DocumentActions`, `share-invoice.ts`.
**Extend:** `DocumentRenderService` (text mapping, logo path), Blade partials (branding config), preview bodies.
**Replace:** the legacy receipt settings section (L-1) and the orphaned page (L-2).
**Remove after migration:** L-2, L-3, L-8 — only after Stage 2 ships.

---

*Audit artifacts (generated PDFs, MediaBox results, verification scripts) live in the session scratchpad under `audit-pdfs/`; nothing was written inside the repository.*
