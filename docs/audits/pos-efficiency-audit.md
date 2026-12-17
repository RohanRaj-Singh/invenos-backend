# Invenos POS Efficiency Audit

**Status:** Read-only audit. No application source, schema, or data was changed.
**Date:** 2026-12-15
**Branch:** `variation/clothing-erp`
**HEAD:** `661100d605ad626d117dbae377bfd29f76942cb1`
**Working tree:** clean at start and at end of the audit.
**Auditor method:** source trace of the complete POS path, targeted automated tests against the isolated test database, and static measurement of the built assets. No production data was read or written.

Evidence labels used throughout:

| Label | Meaning |
| --- | --- |
| `[S]` | Confirmed by source inspection |
| `[T]` | Confirmed by an automated test executed in this audit |
| `[B]` | Confirmed by browser/device testing |
| `[U]` | Not yet verified |

No `[B]` evidence exists in this audit: no isolated running instance was available, and the repository's Playwright setup intentionally does not boot a server so it can never touch the developer database. Every claim that would need a real browser or scanner is labelled `[U]`.

---

## 1. Executive summary

The POS backend is in good shape. Product lookup is server-side, bounded, and company-scoped. Sale prices and totals are recomputed on the server. Checkout is idempotent. The receipt is rendered from the persisted sale. Opening stock goes through the inventory service inside the product-creation transaction. The targeted tests for those behaviours pass.

The interaction layer is where a cashier loses time:

1. **The till is not scan-ready when it opens.** Nothing is focused, and there is no global scanner capture. The first scan after opening the screen can be lost unless the cashier clicks the search box first. `[S]`
2. **A scan can be dropped by the search debounce.** Pressing Enter immediately after the last barcode character starts an exact lookup, then the pending 150 ms debounce fires and aborts it. The scan disappears. If an older fuzzy result is still on screen, Enter can instead add the wrong product. `[S]` `[U]` for the timing outcome.
3. **An unknown barcode is silent and stays in the box.** The next scan is appended to the old code, so one unknown item corrupts every scan after it until the cashier clears the field. `[S]`
4. **Scanner keystrokes follow focus.** While a quantity, price, or amount field is focused, a scan types into that field instead of the cart. The worst case is a barcode appended to "Amount received". `[S]` `[U]` for the field-level runtime reproduction.
5. **Hold Sale is a one-way door.** The button is offered by default, the cart is removed, and nothing in the product reads the held list back. `[S]`
6. **Printing the receipt leaves the POS.** Print navigates the same tab to the receipt print surface. `[S]`
7. **Product entry is not barcode-first.** In the product form the Name field is focused on mount, the barcode field is hidden under "More Options", and Enter anywhere in the form saves and starts a new product. A scan on that page can become a product named with the barcode. `[S]` `[U]` for device confirmation.

Nothing in this audit produced a reproduced `P0`. Two `P1` scan-path findings would become `P0` if runtime testing reproduces a wrong tender or a wrong product being charged.

What is already good and should not be rebuilt:

- Bounded, company-scoped POS search (`searchForPos`, `GET /sales/pos/products`). `[T]`
- The catalogue is no longer shipped with the POS page. `[T]`
- Exact barcode and SKU lookup at the endpoint. `[T]`
- Persisted-sale receipt payload. `[T]`
- Server-side price, discount, tender, and stock handling in the sale transaction.
- Unit conversion on unit switch (`switchUnit`). The previous audit's `D-01` is fixed.
- `Ctrl+Enter` is guarded against open dialogs and the search box has its own modifier guard. The previous `D-17` is fixed.
- The search focus handle is now attached. The previous `D-21` is fixed.

---

## 2. Repository and branch verification

| Item | Value |
| --- | --- |
| Branch | `variation/clothing-erp` |
| HEAD | `661100d` — "App manifest, Reports and basic mobile responsive improvements" |
| Working tree | clean (no staged, unstaged, or untracked changes) |
| POS page | `resources/js/Pages/pos/SaleBill.tsx` (1,508 lines) |
| POS route | `GET /sales/pos` → `SaleController@create` (`routes/web.php:293`) |
| POS product lookup | `GET /sales/pos/products` → `SaleController@posProducts` (`routes/web.php:294-296`) |
| Checkout | `POST /sales` → `SaleController@store` (`routes/web.php:292`) |
| POS endpoint tests | `tests/Feature/Sales/PosProductSearchTest.php`, `tests/Feature/Sales/CheckoutReceiptTest.php` |
| Search-gate JS test | `tests/js/pos-search-gate.test.ts` |

Existing POS audit documents reviewed (not assumed to be still accurate):

- `docs/audits/pos-transaction-integrity-audit.md` (2026-11-10)
- `docs/audits/pos-integrity-and-frontend-completion.md` (2026-11-17)
- `docs/architecture/pos-purchase-ux-audit.md`
- `docs/architecture/pos-purchase-component-integrity-audit.md`

Spot-check of their findings against the current tree:

| Earlier finding | Current state | Evidence |
| --- | --- | --- |
| Unit switch kept the old quantity (`D-01`) | Fixed: `switchUnit` converts quantity by factor | `resources/js/domain/products/unit-selection.ts:136-150` |
| `Ctrl+Enter` fired inside inputs and dialogs (`D-17`) | Fixed: target and open-surface guards, search ignores modified Enter | `useKeyboardShortcuts.ts:68-98`, `SearchBar.tsx:57-62` |
| Search focus ref was never attached (`D-21`) | Fixed: `useImperativeHandle` exposes `focus()` | `SearchBar.tsx:53-55` |
| Duplicate checkout was not idempotent (`C-03`) | Addressed: checkout key + fingerprint + replay | `SaleBill.tsx:84-89, 865-867`, `SaleService.php:152-161, 573-584` |
| Receipt was built from client data (`H-06`) | Addressed: persisted `receiptSale` payload | `SaleController.php:140-142, 166-209`; `[T]` `CheckoutReceiptTest` |
| Search blur timer was never cleared (`D-22`) | Still present | `SearchBar.tsx:111-113` |
| Dead `handleSearchKeyDown` (`D-25`) | Still present and unused | `SaleBill.tsx:751-760` |
| POS e2e selectors matched nothing (`D-26`) | Result rows now have `role="option"` | `SearchBar.tsx:149-195` |

The earlier audits remain useful background, but this document re-derives each finding from the current tree.

---

## 3. Method, tests, and limits

### What was executed

| Command | Result |
| --- | --- |
| `npm test` | **100 tests passed, 0 failed** (includes `pos-search-gate.test.ts`) |
| `php vendor/bin/phpunit --filter "PosProductSearchTest\|CheckoutReceiptTest"` | **9 tests passed, 61 assertions** |
| `php vendor/bin/phpunit --filter "ProductValidationIsolationTest\|CompanyPriceIsolationTest\|SecurityHardeningTest\|FoundationCompatibilityTest"` | **25 tests passed, 58 assertions** |

The PHP tests use `invenos_testing` (MySQL), configured in `phpunit.xml`. That is an isolated test database, not the development or production database.

### What was not executed

- No browser or Playwright run. The e2e suite needs a separately booted server against a dedicated database (`playwright.config.ts:25-31`); none was running, and starting one against the developer `.env` would violate the safety rules.
- No physical barcode scanner or mobile device.
- No load test or query profiling against a production-sized catalogue.
- No production data, no real sale, no purchase.

Where a claim depends on one of these, it is marked `[U]` rather than asserted.

---

## 4. Current POS workflow

### 4.1 Normal cash sale as implemented

```mermaid
flowchart TD
    accTitle: Current POS Sale Flow
    accDescr: The cashier opens POS, scans or searches, adds lines, opens the confirm dialog, optionally passes a stock warning, then must dismiss the receipt before the next sale.

    open["Open /sales/pos"] --> idle["Header + search + empty cart<br/>no field focused"]
    idle --> scan["Scan or type into search"]
    scan --> debounce["150 ms debounce"]
    debounce --> results["Server results (max 8)"]
    results --> enter["Enter or click result"]
    enter --> cart["Cart line added<br/>search cleared and refocused"]
    cart -->|"next item"| scan
    cart --> record["Click Record Sale<br/>or Ctrl+Enter"]
    record --> confirm["Confirm Sale dialog"]
    confirm --> stock{"Cached stock<br/>sufficient?"}
    stock -->|"no"| warn["Insufficient Stock dialog"]
    warn -->|"Proceed"| submit["POST /sales"]
    stock -->|"yes"| submit
    submit --> receipt["Full POS page re-rendered<br/>with persisted receipt"]
    receipt -->|"Print Receipt"| leave["Navigate away to<br/>/sales/{id}/receipt-print"]
    receipt -->|"New Sale"| reset["resetSale + focus after 100 ms"]
    reset --> idle

    classDef friction fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d
    class idle,confirm,stock,warn,leave friction
    class submit,receipt good
```

### 4.2 Interaction cost of one cash sale

| Step | Mouse | Keyboard | Notes |
| --- | --- | --- | --- |
| Focus search | 1 click | `F2` | Nothing is focused on open |
| Scan each item | 0 | 0 | Only if search has focus |
| Record sale | 1 click | `Ctrl+Enter` | |
| Confirm sale | 1 click | Tab to button + Enter | No Enter handler on the dialog |
| Stock warning (if any) | 1 click | Tab + Enter | Appears for zero-stock inline products |
| Dismiss receipt | 1 click | Escape | `New Sale` also needed |
| Print receipt | 1 click | Tab to Print + Enter | Leaves the POS screen |

A clean sale is therefore two intentional actions after scanning (`Record`, `Confirm`) plus `New Sale`, and printing adds a navigation away and back.

---

## 5. Initial POS experience

| Question | Answer | Evidence |
| --- | --- | --- |
| Does the product list appear immediately? | **No.** The POS is search-only. The empty query endpoint returns `[]`, and the page ships no products. | `SaleController.php:85-87`, `SaleController.php:159-163`, `[T]` `test_the_pos_page_no_longer_ships_the_catalogue` |
| Is the search input automatically focused? | **No.** The search input has no `autoFocus`, and no mount effect focuses it. The only `autoFocus` in `SaleBill.tsx` is the inline price editor. | `SearchBar.tsx:103-117`, `SaleBill.tsx:1152` |
| Can a cashier immediately start typing? | **No**, not until they click the field or press `F2`. | `[S]` |
| Can popular/frequent products be shown without loading the catalogue? | **No.** The `q` parameter is required; an empty query short-circuits to an empty array. | `SaleController.php:83-87`, `ProductService.php:61-63` |
| Does POS restore stale cart state? | **Yes, unconditionally.** Cart, customer, discount, product cache, and checkout key are restored from `sessionStorage` with no timestamp, expiry, or price/stock revalidation. | `SaleBill.tsx:77-133, 342-379` |
| Does it delay initial interaction unnecessarily? | Not with an artificial delay, but the opening state wastes the first interaction and the customer list is loaded in full. | `SaleController.php:160` |

The POS settings already contain `auto_focus_barcode`, `barcode_scanner_enabled`, and `show_product_images`, but none of them is read by the POS page. Only `default_payment_method` and `enable_hold_sales` are consumed. `[S]` (`SaleBill.tsx:237-242`; `SettingService.php:64-72`)

### Recommended opening experience

1. Focus the search/scanner input on mount and after every cart action, dialog close, sale completion, and error.
2. Show a small "Frequent" strip (8 items) and a "Recent" row (last 4) from a tiny company-scoped endpoint, so the screen is useful before the first keystroke and does not need the catalogue.
3. Keep a global scan buffer active so a scan works even if focus was lost (see §6.3).
4. Restore a cart only when it is recent (30-60 minutes), show "Cart restored from HH:MM" with a Discard action, and revalidate prices/stock before checkout.
5. Clear POS client state on logout as well as on company switch.

---

## 6. Barcode audit

### 6.1 Inventory / product entry

| Capability | Status | Evidence |
| --- | --- | --- |
| Barcode can be entered while creating a product | **Yes, but hidden.** It lives in the collapsed "More Options" section. | `ProductForm.tsx:61, 486-500` |
| Barcode field accessible in quick-entry mode | **No.** The visible quick-entry fields are name, costs, price, category, units. Barcode and opening stock are under More Options. The POS quick-create sheet has no barcode field at all. | `ProductForm.tsx:394-466, 486-526`; `QuickProductSheet.tsx:137-159` |
| USB HID scanner can populate the field | **Only when the field is focused.** The Name input is auto-focused on mount, so a scan goes there first. | `ProductForm.tsx:113-119` |
| Barcode is saved correctly | **Mostly.** Company-scoped uniqueness is validated on create. A barcode that collides with a soft-deleted product in the same company is silently suffixed (`BASE-1`). No DB unique constraint remains. | `CreateProductRequest.php:34-39`; `ProductController.php:73-84`; migration `2026_07_28_043414` |
| Duplicate barcodes are detected | **Partially.** HTTP create/update validate within the company (update includes trashed). There is no DB constraint, no live field check, no per-selling-unit check, and clone/template import can copy a barcode. | `CreateProductRequest.php:34-39`; `UpdateProductRequest.php:42-54`; `ProductCloneService.php:32`; `[T]` `test_barcode_validation_is_company_scoped` |
| Multiple barcodes per product | **Schema supports it, product does not.** `selling_units.barcode` exists, but the create path drops it for custom units, there is no UI field, and POS never searches it. | `ProductService.php:183-192, 358-387`; `SellingUnit` migration `2026_07_25_204226` |
| Opening stock is recorded correctly | **Yes for the full form.** It goes through `InventoryService::recordOpeningStock` inside the create transaction. The POS quick-create sheet never collects stock. | `ProductService.php:159-174`; `InventoryService.php:124-157` |

Device-level confirmation of scanner behaviour in the product form is `[U]`.

### 6.2 POS barcode path

| Capability | Status | Evidence |
| --- | --- | --- |
| Exact barcode lookup | **Yes** at the endpoint, exact match is tried first on the barcode index | `ProductService.php:85-96`; `[T]` `test_sku_and_exact_barcode_are_found` |
| Automatic cart addition | **Yes**, through Enter/`onSubmit` or clicking a result | `SearchBar.tsx:63-71`; `SaleBill.tsx:559-574, 1069-1070` |
| Repeated scans | **Increment the existing line** keyed by `productId` | `SaleBill.tsx:465-477` |
| Quantity increment | **Yes**, by one unit of the line's current unit | `SaleBill.tsx:472-474` |
| Unknown barcode handling | **Silent.** No message, no beep, and the typed code stays in the input. | `SaleBill.tsx:559-574` |
| Duplicate barcode handling | **Ambiguous.** The endpoint can return several products; the client takes the first exact match and never asks which one. | `SaleBill.tsx:567-573`; `ProductService.php:88-96` |
| Scanner Enter suffix | **Supported** as a normal Enter key | `SearchBar.tsx:63-71` |
| Scanner when search is not focused | **Not supported.** There is no global scan listener; keys go to the focused element or nowhere. | `useKeyboardShortcuts.ts:65-103` |
| Scanner during payment/dialogs | **Not isolated.** No guard or capture exists. If an input is focused, digits go there. | `[S]`; `[U]` for which field is focused at runtime |
| Company-specific product isolation | **Yes.** The `Product` model is company-scoped, and a test proves another company's product is excluded. | `BelongsToCompany.php:10-25`; `[T]` `test_name_search_is_company_scoped_and_bounded` |

### 6.3 The scan race (source-confirmed)

`SearchBar` handles Enter in one of two ways (`SearchBar.tsx:63-71`):

- if results are visible and a row is highlighted, it adds that row immediately;
- otherwise it calls `onSubmit(query)`.

`SaleBill` runs a 150 ms debounced search on every query change (`SaleBill.tsx:532-555`). The debounce uses the same latest-request gate as the submit path (`SaleBill.tsx:509, 516-530`).

```mermaid
sequenceDiagram
    accTitle: Scan Enter Race
    accDescr: A fast Enter after the last barcode character starts an exact lookup, then the pending debounce starts a second request and aborts the first, so the scan result is discarded.

    participant C as Cashier/Scanner
    participant UI as SearchBar + SaleBill
    participant T as 150 ms timer
    participant API as /sales/pos/products

    C->>UI: types last barcode character
    UI->>T: setTimeout(runProductSearch, 150)
    C->>UI: Enter (before timer fires)
    UI->>API: request R1 (submitProductSearch)
    T->>API: request R2 at +150 ms
    Note over API: R2 begins and aborts R1
    API-->>UI: R1 returns, isLatest() = false
    UI-->>C: nothing added, query still in the box
```

Two outcomes are possible:

1. If no results are on screen, the exact lookup is cancelled and the scan is dropped. The cashier sees nothing happen.
2. If results from an earlier partial query are still on screen, Enter adds the highlighted fuzzy match instead of the exact barcode product. That can charge the wrong item and price.

The first outcome is a timing race, so its frequency is `[U]`; the code path is `[S]`. The fix is to cancel the pending debounce when Enter/submit starts, and to make Enter always do an exact barcode/SKU lookup before any fuzzy result is eligible.

### 6.4 Unknown barcode

After a failed lookup:

- `searchResults` becomes `[]`;
- the search text is not cleared (`addToCart` is the only clear path, and it is not reached);
- no toast, sound, or red state is shown;
- the next scan is appended to the previous code, e.g. `8901234567890890987654321`.

A simple "not found" beep plus `select()` on the input (or clearing it) would make the next scan correct.

### 6.5 Scanner outside the search field

There is no hidden scan buffer. The only global key handler handles function keys and `Ctrl+Enter` (`useKeyboardShortcuts.ts:65-103`). Therefore:

- at POS open, before any click, the first scan has no target;
- while editing a quantity or price, the scan edits that number;
- while the amount field is focused, the scan edits the tendered amount;
- while a dialog is open, the scan goes to whatever the dialog focused.

The first is `[S]`. The field-level consequences need a scanner or simulated keystrokes in a browser (`[U]`).

---

## 7. Multi-product checkout

Traced sequence: scan A, B, C, A again, then keep scanning.

| Requirement | Result | Evidence |
| --- | --- | --- |
| Different products create separate lines | **Yes** | `SaleBill.tsx:465-495` |
| Repeated product increments quantity | **Yes** (same unit) | `SaleBill.tsx:466-477` |
| Totals update immediately | **Yes**, derived with `useMemo` from cart/overrides/discounts | `SaleBill.tsx:399-455` |
| Search stays ready for the next scan | **Yes** after a successful add: `addToCart` clears and refocuses | `SaleBill.tsx:496-498` |
| No mouse needed between scans | **Yes in principle**, but only while the race in §6.3 and the focus loss in §6.5 do not intervene | `[S]` |
| Stock and pricing remain correct | **Server side yes**; the client-side stock check uses a cached snapshot and can be bypassed | `SaleBill.tsx:807-830`; `InventoryService.php:714` |

Additional cart defects found while tracing:

- **Same product, two lines.** Search results carry a numeric product id; inline-created products carry a string id (`mapQuickProductResponse` returns `String(product.id)`). `addToCart` compares with `===`, so the same product added once from search and once from quick create becomes two lines. `[S]` (`SaleBill.tsx:466`; `quick-product.ts:22-24`)
- **Rescan after unit switch.** If a line was switched from Piece to a 12-piece Pack, scanning the barcode again adds one Pack, not one Piece. The cashier can overcharge by the pack factor without noticing. `[S]` (`SaleBill.tsx:472-474`)
- **Stock bypass.** The Insufficient Stock dialog offers "Proceed with Sale" to anyone who can reach POS. The server accepts `bypass_stock_check` from the request with no capability check, overriding product and company negative-stock policy. `[S]` (`SaleBill.tsx:1384-1404`; `CreateSaleRequest.php:60`; `InventoryService.php:714`)

---

## 8. Keyboard-first operation

### 8.1 Current map

| Key | Implemented behaviour | Guard | Problem |
| --- | --- | --- | --- |
| `F2` | Focus product search | Ignored while any text input is focused (except F9) | Cannot return to search from the amount or quantity field |
| `F3` | Open customer picker | Ignored while typing / dialog open | Works by clicking the trigger |
| `F4` | Shows a toast with the quantity and "use +/−" | Ignored while typing | Help dialog says "Edit the quantity of a line"; it does not |
| `F9` | Desktop: opens Confirm Sale. Mobile: opens payment drawer | Works even while typing | Inconsistent and mislabelled as "Open payment" |
| `Ctrl+Enter` | Opens Confirm Sale | Blocked in dialogs; works from inputs | No second press confirms |
| `Enter` (search) | Add highlighted result or exact lookup | Only when a result exists or submit is provided | Race in §6.3 |
| `↑` / `↓` | Move through results | Only when results are visible | Fine |
| `Esc` (search) | Clear search and hide results | Only when results are visible and non-empty | Does nothing when text exists but the panel is closed |
| `Esc` (dialog) | Close dialog | Base UI | Fine |
| `Enter` (confirm dialog) | Nothing explicit | — | Primary action is not wired; focus order starts with Back `[U]` |

### 8.2 Missing shortcuts

No shortcut exists for: remove line, hold sale, resume held sale, clear cart, cart discount, line discount, payment method, quick-pay amount, new sale, print receipt, focus amount. Quantity and price editing are reachable only by tabbing through the table or by mouse.

### 8.3 Recommended map

| Action | Key | Notes |
| --- | --- | --- |
| Focus search / scanner | `F2` | Always, including from other inputs; only disabled inside a modal that owns text |
| Customer picker | `F3` | Open, type, `Enter` select, `Esc` close |
| Focus quantity of selected/last line | `F4` | Must really focus the quantity editor |
| Hold sale | `F8` | Show held list; `Esc` cancels |
| Resume held sale | `F8` then `↑/↓` `Enter` | Same surface |
| Payment / amount | `F9` | Focus the amount input on desktop, open the drawer on mobile |
| Primary action | `Enter` | Add highlighted result → open payment → confirm sale → confirm dialog |
| Secondary / back | `Esc` | Close dialog, cancel edit, then clear search |
| Remove selected line | `Delete` | With undo |
| Cart discount | `Alt+D` | |
| Payment method 1-5 | `Alt+1`…`Alt+5` | Cash, card, transfer, Easypaisa, JazzCash |
| Quick amount | `Alt+F` / `Alt+H` / `Alt+0` | Full / half / none |
| New sale | `Alt+N` | Focus search afterwards |

Rules to keep: global function keys never fire while a modal is open; `Enter` never submits a transaction from an arbitrary input; `Esc` never clears the cart.

---

## 9. Performance audit

### 9.1 Measured

| Metric | Value | How measured |
| --- | --- | --- |
| JS required by the POS route | **19 files, 551,605 bytes raw, ~168,652 bytes gzip** (sum of per-file gzip) | `public/build/manifest.json` + file sizes of the SaleBill entry and its imports |
| POS page chunk | 28,957 bytes raw | `public/build/assets/SaleBill-DoHP6jTo.js` |
| Search debounce | **150 ms** | `SaleBill.tsx:544-549` |
| Search result cap | **8** (max 20) | `SaleController.php:77-89` |
| HTTP requests per settled search | **1** | `SaleBill.tsx:516-530` |
| SQL query blocks per search | **up to 5** (barcode, SKU, name prefix, code prefix, contains) | `ProductService.php:88-149` |
| SQL statements per search, worst case | **up to 15** (5 blocks × product query + 2 eager loads) | same; not profiled |

### 9.2 Not measured

No running instance with production-like data was available, so these are explicitly unmeasured: POS initial load time, search latency, checkout latency, cart update latency, and real request payload sizes. The numbers above are static facts about the code and the built assets, not timings.

### 9.3 Source-derived risks

| Risk | Detail | Evidence |
| --- | --- | --- |
| One-character search does full work | Only the empty query short-circuits; a single character can run all five blocks including the leading-wildcard contains scan | `ProductService.php:61-63, 88-149` |
| Leading-wildcard fallback cannot use an index | `LIKE '%q%'` on name is the last block and is always a scan when reached | `ProductService.php:142-149` |
| SKU exact lookup lacks a matching index | Index is `(organization_id, sku)`; the query filters `company_id` + `sku` | migration `2026_11_04_000004`; `ProductService.php:98-106` |
| Barcode and name indexes exist | `(company_id, barcode)` and `(company_id, name)` were added for this | migration `2026_12_08_000001` |
| Full customer list on every POS render | Unbounded `get()` of all customers, shipped again after every checkout | `SaleController.php:160, 140-142` |
| Checkout re-renders the POS | POST returns the whole POS page with the receipt instead of a small receipt payload | `SaleController.php:140-142` |
| Product create page loads 999 products | Only used to seed a SKU sequence number | `ProductController.php:52-59`; `ProductForm.tsx:114` |
| Whole page re-renders per keystroke | 1,508-line component holds search state; no memo boundary | `[S]`; responsiveness `[U]` |

Recommended database/query work: add `(company_id, sku)`; require at least 2-3 characters before the fuzzy blocks (Enter lookup must bypass the minimum); merge the five blocks into one prioritized query or cache recent lookups; keep exact barcode/SKU on their indexes; profile the contains fallback on a large catalogue before choosing between FULLTEXT and a trigram index.

---

## 10. Competitor benchmark

Sources: Shopify POS documentation[^1], Odoo 18 Point of Sale documentation[^2], and Square's hardware support catalogue[^3]. Square's day-to-day screen details below are general product knowledge, not re-verified here. These products change often; this is a pattern comparison, not a feature-parity claim.

| Pattern | Invenos POS today | Shopify POS | Square POS | Odoo POS |
| --- | --- | --- | --- | --- |
| Product discovery at open | Search only; empty screen | Product view + search; customizable smart-grid tiles | Item library / favorites (general) | Product grid with a limited initial load and "Search more" |
| Barcode scanner | Only if search is focused | Supported hardware; scanner is a first-class device | Supported hardware | Scan adds directly to cart; repeated scans increase quantity |
| Direct cart addition | Enter/click result | Tap product (and variant) | Tap item | Click product |
| Product creation in POS | Inline quick create (name + price); no barcode or stock | Add custom sale item | Item management (general) | Create customers in POS; product management mostly backend |
| Keyboard operation | Partial F-key layer | Touch-first | Touch-first | Keypad plus barcode-driven flow |
| Checkout path | Record → Confirm → (stock) → receipt → New Sale | Cart → payment | Cart → charge | Payment → Validate → New Order |
| Session/cash control | No register session | Cash register management | Cash drawer sessions | Open/close session with cash control |

What to copy:

- Odoo's scanner-first rule: a scan adds to the cart, repeated scans increment, with no dependency on a visible dropdown.
- Shopify's grid: a small set of useful tiles beats an empty screen, without shipping the catalogue.
- Square/Odoo session discipline: a shared terminal needs an explicit session owner and a clean handoff.

What not to copy for a Pakistani SME:

- Loyalty, gift cards, multi-location inventory, and complex promotion engines.
- Full offline replication with conflict resolution. A retry-safe queue is enough at first; checkout is already idempotent.
- Restaurant/self-order surfaces.

Pakistan-specific recommendations: scanner reliability and cash handling matter more than touch polish; support Easypaisa/JazzCash as first-class methods (already present); print an 80 mm receipt without leaving the sale screen; keep credit sales tied to a phone-number customer; assume power/internet interruptions and persist the cart locally.

---

## 11. Confirmed defects register

Severity: **P0** critical financial/operational, **P1** broken or seriously inefficient workflow, **P2** significant usability problem, **P3** minor.

### P0

No P0 was confirmed. Escalation candidates: `POS-02` (wrong item charged) and `POS-04` (barcode typed into tender) become P0 if runtime testing reproduces the wrong amount or wrong product.

### P1

| ID | Finding | Evidence | Repro | Proposed fix |
| --- | --- | --- | --- | --- |
| `POS-01` | POS opens with no focused field and no global scan capture; the first scan can be lost | `[S]` `SearchBar.tsx:103-117`, `SaleBill.tsx` (no mount focus), `useKeyboardShortcuts.ts:65-103` | Open `/sales/pos`, scan immediately | Focus search on mount; add a global scan buffer; refocus after every action/error |
| `POS-02` | Scan Enter can be cancelled by the pending debounce, or add a stale fuzzy result | `[S]`, outcome `[U]`: `SaleBill.tsx:532-574`, `SearchBar.tsx:63-71` | Type a barcode quickly and press Enter within 150 ms | Cancel the pending debounce on submit; exact barcode/SKU lookup before any fuzzy add; ignore stale results |
| `POS-03` | Unknown barcode is silent and keeps the text; the next scan is concatenated | `[S]`: `SaleBill.tsx:559-574` (no clear/no message) | Scan an unregistered barcode, then scan a valid one | Error beep + toast; select/clear the input; add a "Create product" action |
| `POS-04` | Scanner keystrokes follow focus into quantity, price, or amount inputs; no isolation | `[S]` for the absence of a guard; field consequence `[U]`: `SaleBill.tsx:1139-1154`, `TransactionItemRow.tsx:210-235`, `PaymentPanel.tsx:104-119` | Focus "Amount received", scan | Global scan buffer with timing/prefix detection; never append scans to numeric inputs; ignore scans in modals |
| `POS-05` | Hold Sale removes the cart but no UI resumes held sales | `[S]`: `SaleBill.tsx:135-143, 791-804`; only `holdSaleItem` reads the held key | Add items, click Hold, look for a resume action | Add a held-sales list (resume/discard) or remove the control |
| `POS-06` | Print Receipt navigates the POS tab away | `[S]`: `ReceiptDialog.tsx:39-43` | Complete a sale, click Print | Open the print surface in a new tab/window; keep POS mounted |
| `INV-01` | Product form: scanner lands in Name (auto-focused) and Enter saves immediately; Enter also hijacks the More Options toggle | `[S]`: `ProductForm.tsx:113-119, 353-362, 392, 473-481` | Open Add Product, scan; or focus More Options and press Enter | Give the barcode field a scan affordance/focus; do not bind Enter-to-save globally |
| `STK-01` | Stock bypass accepted from any POS user, overriding negative-stock policy | `[S]`: `SaleBill.tsx:1384-1404`, `CreateSaleRequest.php:60`, `InventoryService.php:714` | Sell more than stock, click Proceed | Require a capability (e.g. `inventory.override_negative`) server-side; hide the action otherwise |
| `SES-01` | Cart and held sales survive logout and are restored to the next user in the same tab | `[S]`: `SaleBill.tsx:342-366`, `AuthContext.tsx:60`, `client-state.ts:1-18` (only company switch clears) | Add items, log out, log in as another user, open POS | Clear company-scoped POS keys on logout and login; scope keys by user/company |

### P2

| ID | Finding | Evidence | Repro | Proposed fix |
| --- | --- | --- | --- | --- |
| `POS-07` | No frequent/recent products; empty query returns nothing | `[S]`: `SaleController.php:83-87`, `ProductService.php:61-63` | Open POS | Small frequent/recent endpoint + 8 tiles; never ship the catalogue |
| `POS-08` | Search cost: 150 ms debounce, up to 15 SQL, 1-char full scan, no minimum length | `[S]`: `ProductService.php:88-149`, `SaleBill.tsx:544-549` | Type one character | Minimum 2-3 chars for fuzzy search; consolidate queries; cache; add `(company_id, sku)` |
| `POS-09` | All customers shipped on every POS render, including after checkout | `[S]`: `SaleController.php:160, 140-142` | Large customer table | Cap or paginate; search endpoint for the picker; partial reload after sale |
| `POS-10` | SKU exact lookup lacks a matching `(company_id, sku)` index | `[S]`: migration `2026_11_04_000004`, `ProductService.php:98-106` | Large catalogue | Add the index; verify with EXPLAIN |
| `POS-11` | Checkout re-renders the whole POS page instead of returning a receipt payload | `[S]`: `SaleController.php:140-142` | Complete a sale | Return JSON receipt for `Accept: application/json`; reset the cart client-side |
| `POS-12` | Confirm dialog has no Enter-to-confirm; primary action is not first | `[S]`: `ConfirmDialog.tsx:136-143`; focus order `[U]` | Open Confirm, press Enter | Autofocus Confirm; `Enter` confirms; `Esc` backs out |
| `POS-13` | Shortcut map is incomplete and partly misleading (`F2` blocked in inputs, `F4` is a toast, `F9` differs by breakpoint, no hold/discount/new-sale shortcuts) | `[S]`: `useKeyboardShortcuts.ts:74-88`, `SaleBill.tsx:932-959`, `ShortcutHelpDialog.tsx:15-34` | Try each advertised key | Adopt the map in §8.3; make the help dialog truthful |
| `POS-14` | Search Escape only clears while results are visible; blur timer is never cleared | `[S]`: `SearchBar.tsx:74-90, 111-113` | Type, click away, press Escape; or refocus within 150 ms | Handle Escape whenever there is text; store/clear the blur timer |
| `POS-15` | Cart restored with no age check or price/stock revalidation | `[S]`: `SaleBill.tsx:109-133, 342-379` | Leave a cart, return hours later | Timestamp + expiry; banner; refresh products by id before checkout |
| `POS-16` | Duplicate barcode ambiguity; POS silently takes the first match | `[S]`: `ProductService.php:88-96`, `SaleBill.tsx:567-573`; clones copy barcodes `ProductCloneService.php:32` | Clone a product, scan its barcode | Enforce per-company uniqueness at DB level or show a chooser; stop copying barcodes on clone |
| `POS-17` | Selling-unit barcodes are neither editable nor searchable | `[S]`: `ProductService.php:358-387`, `searchForPos` only reads `products.barcode` | Set a unit barcode via import, scan it | Decide the policy: one barcode per product, or search `selling_units.barcode` too and expose the field |
| `POS-18` | Cart stock/price is a snapshot; the pre-submit stock check can mislead | `[S]`: `SaleBill.tsx:810-827` (`stockQuantity` from cache) | Two terminals sell the same stock | Refresh at checkout, or drop the pre-check and show the server error |
| `POS-19` | Payment method and quick-pay controls are mouse-only | `[S]`: `PaymentPanel.tsx:86-127` | Try to change method with the keyboard | Method keys and quick-amount keys (see §8.3) |
| `POS-20` | Discount limit is enforced server-side but not shown in the UI | `[S]`: `SaleService.php:328-356`; `TransactionSummary` / `DiscountInput` have no limit | Enter an over-limit discount | Pass the employee limit and warn/block before submit |
| `POS-21` | Same product can become two cart lines (string vs numeric product id) | `[S]`: `SaleBill.tsx:466`, `quick-product.ts:22-24` | Quick-create a product, then add it via search | Normalize ids to strings at every cart boundary |
| `POS-22` | Rescan after a unit switch increments the switched unit, not the scanned unit | `[S]`: `SaleBill.tsx:466-477` | Switch line to Pack-12, scan once | Scan should add one default unit, or prompt; keep line semantics explicit |
| `INV-02` | Barcode and opening stock are hidden under More Options | `[S]`: `ProductForm.tsx:61, 486-526` | Open Add Product | Put barcode and opening stock in the visible entry area; add a scan affordance |
| `INV-03` | Barcode is not cleared after Save & Add Next | `[S]`: `ProductForm.tsx:330-341` | Save & Add Next with a barcode | Reset barcode (and review other fields) |
| `INV-04` | POS quick create collects no barcode or stock; the new product immediately triggers a stock warning | `[S]`: `QuickProductSheet.tsx:72-91`, `SaleBill.tsx:807-830` | Create a product inline, add it, checkout | Optional barcode + opening stock, or an explicit "new product, no stock" exemption |
| `PERF-01` | Product create page loads up to 999 products just for a SKU sequence | `[S]`: `ProductController.php:52-59`, `ProductForm.tsx:114` | Open Add Product with a large catalogue | Pass a single sequence/count value |
| `UX-01` | Mobile cart line removal has no undo (desktop does) | `[S]`: `SaleBill.tsx:1222-1224` vs `685-721` | Remove a line on mobile | Share the undo toast |
| `UX-02` | Two rapid confirm clicks can generate two checkout keys before state updates (the idempotency key is per call, not per cart) | `[S]` race possibility, `[U]`: `SaleBill.tsx:832-869` | Double-click Confirm | Generate the key when the cart is first created, or guard with a ref |
| `UX-03` | Receipt dialog has no keyboard path to New Sale; closing with X does not refocus search | `[S]`: `ReceiptDialog.tsx:142-158`, `SaleBill.tsx:1340-1345` | Close receipt with X, try to scan | Autofocus New Sale; `Enter` starts a new sale; always refocus search |

### P3

| ID | Finding | Evidence | Proposed fix |
| --- | --- | --- | --- |
| `HYG-01` | "Session #" is `productCache.length + 1`, so it changes while a session is running | `[S]`: `SaleBill.tsx:457, 1025-1027` | Remove it or use a real session identifier |
| `HYG-02` | POS settings that are stored but never consumed: `auto_focus_barcode`, `barcode_scanner_enabled`, `keyboard_shortcuts_enabled`, `confirm_before_deleting`, `show_product_images`, `default_customer`, `auto_print_receipt` | `[S]`: `SettingService.php:64-72`; only two keys are read in `SaleBill.tsx:237-242` | Implement or delete each setting |
| `HYG-03` | Dead code: `handleSearchKeyDown`, `resultsRef`, `usePersistence`, `useDialogs`, `useTransactionSearch` | `[S]`: `SaleBill.tsx:336, 751-760`; no importers for the hooks | Delete |
| `UI-01` | Loading skeleton and the previous result panel render at the same position while a new search is in flight | `[S]`: `SearchBar.tsx:141-206` | Replace results with the skeleton, or show a small inline spinner |
| `UX-04` | `beforeunload` prompt fires whenever the cart is non-empty | `[S]`: `SaleBill.tsx:381-389` | Keep it, but make it explicit and only when there are unsaved changes |
| `SEC-01` | Inline fetch relies on the browser's `Sec-Fetch-Site: same-origin` for CSRF rather than sending a token | `[S]`: `InlinePartyForm.tsx:86-90`, `QuickProductSheet.tsx:86-91`; framework check `PreventRequestForgery.php:143-160` | Send `X-XSRF-TOKEN` for robustness on older browsers/clients |

---

## 12. Potential defects requiring runtime verification

These are plausible but were not reproduced. Each has a concrete verification step.

| ID | Claim | Why uncertain | Verification step | Expected |
| --- | --- | --- | --- | --- |
| `RT-01` | Scan lands in the amount field and records a fully-paid sale | Depends on focus at the moment of scanning | On an isolated build: add items, click Amount received, scan | Amount must not change; scanner must route to search |
| `RT-02` | Enter within the debounce window drops the scan | Timing-dependent | Throttle the API or add latency, scan and press Enter immediately | Reproduce the dropped add, then fix |
| `RT-03` | Stale fuzzy results are added on Enter | Needs a slow response and an earlier result set | Search a prefix, pause, then scan the full code and press Enter | Wrong product is added |
| `RT-04` | Confirm dialog focuses Back, so Enter backs out | Base UI focus behaviour is not asserted in tests | Open Confirm and press Enter | Document focus; make Confirm the primary |
| `RT-05` | Double-click Confirm creates two sales | React state batching | Automated browser double-click on Confirm | Exactly one sale; if two, the checkout key must be created once per cart, not per call |
| `RT-06` | Product-form scan becomes a saved product named with the barcode | Needs a real HID scanner | Scan on Add Product | No save; barcode goes to a barcode field |
| `RT-07` | Duplicate barcode adds the wrong product | Needs duplicate data | Create two products with the same barcode, scan | A chooser or a deterministic rule |
| `RT-08` | Large catalogue search is slow | No production-like data | Seed 50k products, profile 1/2/3-char queries | Establish a budget (e.g. < 300 ms server time) |
| `RT-09` | POS bundle load is slow on low-end devices | No device testing | Throttled CPU/network run | Establish a budget (e.g. interactive < 3 s) |

The repository's Playwright suite can be used once a server is booted against a dedicated database (`playwright.config.ts:25-31`).

---

## 13. Efficiency barriers

Grouped by where the cashier loses time:

1. **Cold start.** No focus, no product tiles, no scan readiness. The cashier must click before the first item.
2. **Scan loop.** Timing race, silent unknown codes, no durable scan buffer, no audible feedback. Each of these turns a 1-second action into a retry or a support call.
3. **Error recovery.** A failed scan leaves the box dirty; a failed inline create leaves a generic toast; a stock problem opens a second dialog after the confirm dialog.
4. **Checkout.** Two dialogs, no Enter confirmation, a full page re-render, then a receipt that must be dismissed before the next sale.
5. **Post-sale.** Print navigates away; New Sale needs a click; closing the receipt leaves focus nowhere.
6. **Inventory entry.** Barcode and opening stock are hidden; Enter saves from any field; the barcode is not reset; the create page loads 999 products.
7. **Terminal hygiene.** The cart survives logout; held sales cannot be resumed; dead settings promise behaviour that does not exist.
8. **Scale.** Unbounded customer props, an unindexed SKU exact path, and an unindexed contains fallback will degrade as the catalogue and customer base grow.

---

## 14. Recommended POS interaction design

### 14.1 Opening

- Search/scanner focused on mount.
- Frequent products (8) and recent products (4) as tiles with stock badges; number keys 1-8 add them.
- If a cart is restored: a banner with the time, total, and Discard; revalidate prices/stock.
- No stale cart from another user.

### 14.2 Scan loop

1. Capture scans globally into a buffer (or keep search focused at all times, including after every action).
2. Exact barcode → add. Exact SKU → add. Multiple exact matches → chooser.
3. Unknown → error beep, red toast, clear/select the input. Never leave the code in the box.
4. Fuzzy results are for typing only; Enter never adds a fuzzy match when the input looks like a complete code.
5. Repeated scan increments the line in the scanned unit (or asks).
6. Ignore scans while a modal is open, except an explicit "scan to add" surface.
7. Success beep; distinct error beep.

### 14.3 Cart

- One line per product id (normalized).
- Stock badge per line; discount and price visible; quantity editable with `F4`.
- `Delete` removes with undo, on desktop and mobile.
- Totals always visible; no layout shift.

### 14.4 Payment

- `F9` focuses the amount (desktop) or opens the drawer (mobile).
- Quick amounts and method keys.
- One confirm surface: `Enter` confirms, `Esc` returns.
- Customer picker inside the payment surface when a balance remains.
- Stock override only with a capability; otherwise show the real error and offer to adjust stock.

### 14.5 Post-sale

- Receipt as a side panel or dialog that does not navigate away.
- `Enter` = New Sale; Print opens a new tab; Share stays.
- Search refocused when the receipt closes, by any path.

### 14.6 Inventory

- Barcode near the name with a "scan" affordance; opening stock visible.
- Enter commits the field, not the whole form; `Ctrl+Enter` saves.
- Barcode cleared after Save & Add Next.
- Duplicate barcode shown inline.
- Optional per-unit barcode only if the business needs it; POS must search whatever is stored.

---

## 15. Prioritized implementation roadmap

| Phase | Goal | Items | Depends on |
| --- | --- | --- | --- |
| 0 — Same-day wins | Remove obvious friction | `POS-01`, `POS-03` (feedback + clear), `POS-13` (F2 always, truthful help), `HYG-01/02/03`, `POS-06` (new tab) | none |
| 1 — Scan reliability | Make every scan count exactly once | `POS-02`, `POS-04`, global buffer, exact-first, stale-result guard, audible feedback, `RT-01/02/03` verification | Phase 0 |
| 2 — Checkout loop | Fewer steps per sale | `POS-11`, `POS-12`, `UX-03`, Enter-to-confirm, JSON receipt, customer picker in payment | Phase 1 |
| 3 — Inventory/barcode | Barcode-first product entry | `INV-01`, `INV-02`, `INV-03`, `INV-04`, duplicate UX, `POS-16/17` policy | none (parallel) |
| 4 — Terminal hygiene | Safe shared terminals and resumable holds | `SES-01`, `POS-05`, `POS-15` | Phase 2 |
| 5 — Performance | Scale to larger catalogues | `POS-08`, `POS-09`, `POS-10`, `PERF-01`, frequent-products endpoint, profiling `RT-08/09` | Phase 1 |
| 6 — Controls | Make money/stock policy explicit | `STK-01`, `POS-20`, `UX-02` | Phase 2 |

Sequencing rationale: fix the scan pipeline before touching checkout (a fast checkout of the wrong item is worse than a slow one); inventory entry is independent and can run in parallel; performance work needs the query shape settled first.

---

## 16. Acceptance criteria

1. Opening `/sales/pos` and typing immediately adds text to the search box; a scan with no prior click adds the scanned product.
2. Scanning 100 consecutive barcodes with a 13-digit code and Enter suffix adds each exactly once; repeated codes increment quantity; no scan is dropped.
3. An unknown barcode produces a visible and audible error and leaves the input ready for the next scan (no concatenation).
4. A scan while the amount, quantity, or price field is focused never changes that field.
5. Duplicate barcode data produces a chooser or a deterministic, documented rule; the wrong product is never charged silently.
6. The search endpoint returns in an agreed budget (e.g. p95 < 300 ms server time) for a 50k-product catalogue at 2+ characters; a 1-character query does not run the contains fallback.
7. POS initial props contain no more than a capped customer list (or none) and no catalogue; the create-product page does not load 999 products.
8. A completed sale returns a small receipt payload and resets the cart without a full POS prop reload.
9. The confirm dialog confirms with Enter and cancels with Escape; focus starts on the primary action.
10. Printing a receipt opens a new tab and leaves the POS mounted; the receipt can be dismissed with Enter starting a new sale.
11. Hold Sale either has a visible resume/discard list or is removed.
12. Logging out and logging in as another user shows an empty POS cart.
13. A cart older than the configured window is not restored silently; a restored cart is revalidated before checkout.
14. Product form: scanning fills a barcode field, does not save, and Save & Add Next clears the barcode.
15. Negative-stock override requires a capability; without it the server rejects the sale and the UI explains why.
16. All existing targeted tests continue to pass (`npm test`; the POS and product-isolation PHPUnit filters).
17. A browser regression test covers: scan → add → scan same → qty 2 → Enter confirm → receipt → new sale.

---

## 17. Appendix: evidence index

### Key files

| Area | File |
| --- | --- |
| POS page | `resources/js/Pages/pos/SaleBill.tsx` |
| Search input/results | `resources/js/features/transactions/search/SearchBar.tsx` |
| Latest-request gate | `resources/js/features/pos/product-search.ts` |
| Keyboard layer | `resources/js/features/transactions/keyboard/useKeyboardShortcuts.ts` |
| Shortcut help | `resources/js/features/transactions/keyboard/ShortcutHelpDialog.tsx` |
| Cart row/quantity | `resources/js/features/transactions/cart/TransactionItemRow.tsx` |
| Unit switching | `resources/js/domain/products/unit-selection.ts` |
| Payment panel | `resources/js/features/transactions/payment/PaymentPanel.tsx` |
| Confirm dialog | `resources/js/features/transactions/dialogs/ConfirmDialog.tsx` |
| Receipt dialog | `resources/js/features/pos/components/ReceiptDialog.tsx` |
| Quick product create | `resources/js/features/products/QuickProductSheet.tsx`, `quick-product.ts` |
| Inline customer create | `resources/js/features/transactions/party/InlinePartyForm.tsx` |
| Company-scoped client state | `resources/js/features/company/client-state.ts` |
| POS controller | `app/Http/Controllers/SaleController.php` |
| Product search/creation | `app/Domains/Products/Services/ProductService.php` |
| Product controller | `app/Http/Controllers/ProductController.php` |
| Product form | `resources/js/Pages/inventory/components/ProductForm.tsx` |
| Barcode validation | `app/Http/Requests/Products/CreateProductRequest.php`, `UpdateProductRequest.php` |
| Stock movement | `app/Domains/Inventory/Services/InventoryService.php` |
| Company scope | `app/Models/Concerns/BelongsToCompany.php`, `app/Domains/Company/Services/CompanyScope.php` |

### Commands used

```bash
git branch --show-current
git rev-parse HEAD
git status --short
npm test
php vendor/bin/phpunit --filter "PosProductSearchTest|CheckoutReceiptTest"
php vendor/bin/phpunit --filter "ProductValidationIsolationTest|CompanyPriceIsolationTest|SecurityHardeningTest|FoundationCompatibilityTest"
```

### External references

[^1]: Shopify. "Selling in person with Shopify POS", "Quick reference for processing a sale in Shopify POS", and "Hardware for Shopify POS". <https://help.shopify.com/en/manual/sell-in-person/shopify-pos>, <https://help.shopify.com/en/manual/sell-in-person/shopify-pos/process-sales-transaction>, <https://help.shopify.com/en/manual/sell-in-person/hardware>
[^2]: Odoo. "Point of Sale" and "Barcodes" (Odoo 18 documentation). <https://www.odoo.com/documentation/18.0/applications/sales/point_of_sale.html>, <https://www.odoo.com/documentation/18.0/applications/sales/point_of_sale/shop/barcode.html>
[^3]: Square. "Hardware" support catalogue (barcode scanners, label printers, cash drawer sessions). <https://squareup.com/help/us/en/topic/hardware>
