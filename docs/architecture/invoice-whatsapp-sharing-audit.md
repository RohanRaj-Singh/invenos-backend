# Invoice PDF & WhatsApp Sharing — Feasibility Audit

**Status:** Read-only audit + implementation plan. No production code changed.
**Date:** 2026-11-27
**Scope:** Sharing generated sale invoices (PDF) and receipts through WhatsApp, from Invenos POS, sale detail, and document print screens.

---

## 1. Existing implementation

### 1.1 PDF generation (server-side, DomPDF)

| Piece | File | Notes |
| --- | --- | --- |
| Dependency | `composer.json:10` | `barryvdh/laravel-dompdf ^3.1` |
| Controller | `app/Http/Controllers/DocumentPdfController.php` | Single `invoice()` action |
| Blade template | `resources/views/documents/invoice.blade.php` | A4, branded, company settings driven |
| Route | `routes/web.php:247` | `GET /sales/{id}/pdf` → `sales.pdf`, middleware `company.permission:sales,printInvoice` |
| Auth scope | inside `company.required` group (`routes/web.php:155`) | Company isolation enforced by `CompanyScope` |

Behavior: `Pdf::loadView(...)->setPaper('a4')` then `->download("{$invoice}.pdf")`. The response is a **forced download** (`Content-Disposition: attachment`). Nothing is persisted server-side — the PDF is generated per request and streamed.

**Key consequence:** the file exists only in the browser's download flow. There is no stored artifact, so there is nothing to link to without adding storage.

### 1.2 Print view (Inertia + browser print)

| Piece | File |
| --- | --- |
| Route | `routes/web.php:246` → `sales.print`, `company.permission:sales,printInvoice` |
| Page | `resources/js/Pages/sales/SalePrint.tsx` |
| Shared components | `resources/js/features/printing/components/*` |

`SalePrint.tsx` renders `DocumentActions` with `pdfUrl={`/sales/${s.id}/pdf`}`. Print itself is `window.print()` on a `no-print`-annotated layout. Identical pattern for purchases (`PurchasePrint.tsx`) and payments (`PaymentPrint.tsx`).

### 1.3 Existing sharing (already partially built)

`resources/js/features/printing/components/DocumentActions.tsx:32-61` already has a **Share dropdown** with three actions:

1. `WhatsApp` → `window.open('https://wa.me/?text=...')` — message only, **no `phone` argument**, no file.
2. `Copy Link` → copies `window.location.href` (the authenticated print URL).
3. `Download PDF` → `window.open(pdfUrl)`.

And `resources/js/features/pos/components/ReceiptDialog.tsx:39-47` has a `Share Receipt` button that **only copies a one-line text summary** to the clipboard.

So: sharing UI exists, but it shares **text, not documents**, and the WhatsApp link does not target the customer.

### 1.4 Image receipts

**None.** There is no canvas capture, no `html2canvas`, no `jsPDF`, no `dom-to-image`. Confirmed by:
- `package.json` has no such dependency.
- Repo-wide search for `html2canvas|jspdf|toDataURL|dom-to-image` returns no source matches outside vendor.

The only "image" in the system is the clinic prescription image pipeline, which is uploads — unrelated to invoices.

### 1.5 Customer phone data

| Piece | File:line |
| --- | --- |
| Column | `database/migrations/2026_07_25_204221_create_contacts_table.php:18` — `string('phone', 50)`, **required**, indexed |
| Model | `app/Models/Contact.php:22` — `phone` fillable |
| Validation | `app/Http/Requests/Contacts/CreateContactRequest.php:23` — `required\|string\|max:50` |
| POS customer list | `app/Http/Controllers/SaleController.php:113` — sends `['id','name','phone']` |

**No normalization and no country-code logic anywhere.** A value like `0300 1234567`, `+92 300 1234567`, `3001234567`, or `03001234567` is all stored verbatim. That is the single biggest UX risk for click-to-chat.

### 1.6 POS completion flow (the target flow)

`resources/js/Pages/pos/SaleBill.tsx:814` posts `/sales` with `with_sale: true`. `SaleController::store` (`:89-91`) re-renders POS with `receiptSale` from `receiptPayload()` (`:128-168`). The cashier sees `ReceiptDialog`.

**Gap found:** `receiptPayload()` returns `customer: ['id', 'name']` only — **no phone**. `SaleBill.tsx:225` hardcodes `phone: ''` when building `ReceiptData`. So at the exact moment of sale completion, the frontend does not have the customer's number. This must be added server-side (one line) for auto-targeted WhatsApp.

### 1.7 Distance to target flow

Current: `Complete Sale → Receipt dialog → Share → copies text`.
Target: `Complete Sale → Share Invoice → WhatsApp → Send` with the actual file.

Missing pieces: phone in receipt payload, phone normalization, and a way to get file bytes into `navigator.share`.

---

## 2. Current limitations

1. **PDF endpoint forces a download.** Fetching it from JS and turning it into a `File` requires an extra request plus CORS-same-origin fetch — workable but it downloads twice if the user also clicks "Download PDF".
2. **No phone at completion time** (see 1.6).
3. **No phone normalization**, so `wa.me` targets will silently open the wrong chat or a contact-picker.
4. **`wa.me/?text=` sends to nobody** — current implementation always makes the user pick a chat.
5. **No image receipt generation**, so "share as image" is currently impossible without new code.
6. **Requires HTTPS for Web Share.** `navigator.share` only exists in a secure context; `.env.example` uses `http://localhost` (localhost is exempt, LAN IP deployments are not).
7. **iOS Safari cannot share downloaded files** — the file must be handed to `navigator.share` as a `File` object created in-page; a download-then-share flow does not work.

---

## 3. Sharing approach comparison

Traffic-light ratings are for **actual Invenos behavior**, not raw spec support.

| # | Approach | Windows Chrome/Edge | Android Chrome | iPhone Safari | Gets the **document** to customer | Complexity |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Web Share API with `files`** | ⚠️ opens OS share sheet, **WhatsApp Desktop not a registered target in most installs** | ✅ best path | ✅ best path (must be user-gesture, must be pre-built File) | ✅ | Low |
| 2 | **`wa.me/<phone>?text=…` click-to-chat** | ✅ | ✅ | ✅ | ❌ text only | Very low |
| 3 | **Download PDF + open `wa.me`** | ✅ reliable fallback | ✅ but user must re-attach manually | ❌ file lands in Files, not attachable from Safari | ✅ with one manual attach | Very low |
| 4 | **Clipboard image paste** | ⚠️ needs PNG generation; WhatsApp Web accepts paste | ⚠️ mobile paste-as-image unreliable | ❌ | ✅ sometimes | Medium |
| 5 | **Temporary signed invoice link** | ✅ | ✅ | ✅ | ✅ (link, not file) | Medium |
| 6 | **WhatsApp Business Cloud API** | server-side | server-side | server-side | ✅ true 1-click | **High + recurring cost** |

### 3.1 Why Web Share is *not* the primary desktop path

Measured on this machine (Windows, Chrome 158 via isolated probe, `share-probe.html`):

```
navigator.share              = true
navigator.canShare           = true
navigator.clipboard.write    = true
ClipboardItem                = true
isSecureContext              = true
PDF canShare(files)          = true      <-- claims success
PNG canShare(files)          = true      <-- claims success
PDF share  -> AbortError: Share failed   <-- actual result
```

**This is the decisive finding.** `canShare({files})` returned `true` for both a PDF and a PNG, and the real `navigator.share()` call **still failed** with `AbortError`. Capability detection is not a guarantee — on Windows the system share sheet frequently has no WhatsApp target, and Chrome aborts.

So the brief's caution is confirmed in practice: **API availability does not imply WhatsApp file sharing works.** Desktop must not depend on it.

### 3.2 Reality on each platform

- **Windows Chrome/Edge:** Web Share exists and can technically pass files, but WhatsApp Desktop is often absent from the share sheet. Unreliable as the only path. `wa.me` + downloaded PDF is dependable.
- **Android Chrome:** `navigator.share({files})` with WhatsApp installed is the best experience available anywhere — one tap to WhatsApp, file attached, prefill dropped into the message box.
- **iPhone Safari:** same strength as Android, **but** the `File` must be constructed in the page during the user gesture. Fetching the PDF on tap then sharing works if the fetch is started on the same tap and the share is awaited. Download-then-share does not.
- **PWA/standalone:** Invenos is not installed as a PWA (no manifest, no service worker), so standalone-mode quirks do not apply today.
- **HTTP/LAN:** sharing silently unavailable; must degrade to download + `wa.me`.

---

## 4. Recommended architecture

**Layered, capability-first, degraded gracefully. One shared helper, no new dependencies.**

```
Share Invoice (single button)
        │
        ├─ 1. Build message + normalized phone        (always)
        │
        ├─ 2. Can this device share FILES?
        │       ├─ YES → fetch /sales/{id}/pdf as File → navigator.share({files, text})
        │       │        (throw/cancel → fall through to 3)
        │       └─ NO  → 3
        │
        └─ 3. Fallback (always works)
                 open wa.me/<normalized>?text=<message>
                 + trigger PDF download so the user can attach it
```

Design rules that follow from the audit:

1. **Never trust `canShare`.** Wrap `navigator.share` in `try/catch` and treat `AbortError` **and** `NotAllowedError` as "fall back", not as an error toast.
2. **Reuse `DocumentPdfController`** — do not build a second PDF path. Add a fetch of the existing URL.
3. **Always include the `wa.me/<phone>` number** when the phone is known; fall back to `wa.me/?text=` (current behavior) when it is not. This alone turns "pick a chat" into "customer's chat".
4. **Do not add image generation in phase 1.** PDF covers the requirement and reuses existing code. Image receipts are a later, optional phase.
5. **Do not build temporary links in phase 1.** They add storage, expiry and access-control surface for a flow that the file share already solves on mobile.

### 4.1 Phone normalization (required, small, server-side)

One helper producing an E.164-ish digit string for `wa.me`:

```
strip non-digits
if starts 00        -> drop 00
if starts 0         -> prefix default country (92)
if length 10 & no cc-> prefix 92
else                -> use as-is
```

Applied at read time (not migration), so existing dirty data works. Pakistani numbers (`03xx xxxxxxx` → `923xxxxxxxxx`) are the common case; the rule is generic enough for imported international numbers to pass through.

---

## 5. Proposed user interaction flow

**Mobile (Android/iPhone) — the good path**

1. Cashier taps **Share Invoice** on the receipt dialog.
2. Share sheet opens with the PDF already attached and the message prefilled.
3. Cashier taps WhatsApp → taps the customer.
4. Done. Two taps, no searching.

**Desktop (Windows)**

1. Cashier taps **Share Invoice**.
2. PDF downloads to Downloads (`INV-1234.pdf`).
3. WhatsApp chat opens with the customer and the invoice message prefilled.
4. Cashier drags the downloaded file into WhatsApp (or uses attach → recent).

One extra drag, but never a failed dialog and never a wrong chat.

**No phone on file**

Same as above, but `wa.me/?text=` opens the chat list. Message and file still correct.

**No permission to print (`sales.print_invoice` missing)** — the button is hidden, consistent with the route middleware. Salesmen have this permission; it is not admin-only.

---

## 6. Required changes

All small; none touch schema.

| # | Layer | Change | Size |
| --- | --- | --- | --- |
| 1 | Backend | `SaleController::receiptPayload()` — add `'phone' => $sale->customer?->phone` | 1 line |
| 2 | Backend | Phone normalizer helper (e.g. `App\Domains\Sales\Support\WhatsAppNumber`) | ~20 lines |
| 3 | Backend | Optional: `?disposition=inline` on `/sales/{id}/pdf` so the same endpoint can serve a browser preview (not required for sharing, useful for `Content-Disposition` control) | ~5 lines |
| 4 | Frontend | `resources/js/lib/share-invoice.ts` — `shareInvoice({ pdfUrl, phone, message })` implementing the layer logic | ~60 lines |
| 5 | Frontend | `ReceiptDialog.tsx` — replace text-copy `shareReceipt()` with `shareInvoice`; pass `saleData.customer.phone` | ~10 lines |
| 6 | Frontend | `SaleBill.tsx:225` — stop hardcoding `phone: ''` | 1 line |
| 7 | Frontend | `DocumentActions.tsx` — route the WhatsApp action through the same helper so print screens behave identically; keep Print and Download unchanged | ~15 lines |
| 8 | Tests | Feature test: receipt payload includes phone; unit test for normalization cases (`0300…`, `+92…`, `0092…`, `300…`, foreign) | ~40 lines |

**No new npm dependency. No new Composer dependency. No storage, queue, or migration.**

---

## 7. Security and operational considerations

- **No new exposure:** the PDF is already gated by `company.permission:sales,printInvoice` inside `company.required`. Fetching it from JS uses the same session; no token is embedded in a URL.
- **Do not implement temporary public links now.** A public signed URL to an invoice exposes customer name, phone, address and totals to anyone holding the link. If it is ever added it must be short-lived, single-document, and revocable — that is a separate decision, not needed for the target flow.
- **Customer data in `wa.me` text:** invoice number and total go in the prefilled message and are visible in the WhatsApp URL history on a shared device. Keep the message to invoice number + total; do **not** put address or phone into the text.
- **Clipboard image path:** rejected — putting a customer invoice image on the shared clipboard of a shop terminal is worse than a share sheet.
- **File size:** a one-page A4 DomPDF is typically 30–120 KB. No memory concern; the existing 12 MB-ish PHP default limits are irrelevant here.
- **MIME type:** `application/pdf` is the only type needed for phase 1. Android/iOS both accept it. Some Android apps reject `text/csv`-style mismatches — not applicable.
- **HTTPS is a hard requirement** for file sharing. Production must serve over TLS; on plain HTTP the helper must degrade to download + `wa.me` (it already does via `navigator.canShare` being absent).
- **No WhatsApp API cost, no browser automation, no undocumented interfaces** — all paths are public deeplinks and standard browser APIs.

---

## 8. Implementation phases

| Phase | Work | Complexity |
| --- | --- | --- |
| **P1 — Correctness** | Phone in receipt payload; normalizer + tests; `wa.me/<phone>` targeting in `DocumentActions` | **Low** — highest value, no new UI |
| **P2 — File share** | `share-invoice.ts`; wire into `ReceiptDialog` and `DocumentActions`; graceful fallback | **Low-Medium** — main risk is iOS gesture handling |
| **P3 — Polish** | Remember last share method per device; success toast; optional inline-preview disposition | **Low** |
| **P4 — Optional, not recommended yet** | Image receipt via `html2canvas`; temporary signed links; WhatsApp Cloud API | **Medium-High** — each needs its own justification |

P1 and P2 deliver the stated goal. P3 is cosmetic. P4 is out of scope and should not be started without a concrete request.

---

## 9. Risks and unresolved decisions

1. **Windows share sheet is unreliable** — proven with `AbortError` despite `canShare === true`. Mitigation is the layered fallback; do not ship a desktop-only share button.
2. **iOS user-gesture timing** — the fetch must begin on the tap and `navigator.share` must be awaited in the same task chain. If it is deferred behind a spinner-then-share, Safari rejects with `NotAllowedError`. Must be implemented and tested on a real iPhone, not just Chrome device emulation.
3. **Dirty phone data** — existing contacts may hold junk (`-`, `N/A`). Normalizer must return `null` rather than a broken number, and the UI must fall back to the chat-picker.
4. **Default country code** — assumed `92`. If Invenos is sold outside Pakistan, this needs to be a company setting. **Unresolved.**
5. **Saleman sees customer phone** — already true via `contacts.view`/POS customer list, so sharing does not widen data access. Confirmed, not a new risk.
6. **Two downloads on desktop fallback** if the user also taps "Download PDF" — acceptable; do not over-engineer.
7. **Unverified on real hardware:** all device conclusions above are from spec + local Chrome probe + code reading. Android/iPhone behavior could not be executed here and must be confirmed by manual device test before release.

---

## 10. Bottom line

The system already has the PDF, the print screens, a share dropdown and customer phones — it is missing only **three small connections**: the phone at completion time, correct number targeting, and handing the existing PDF to the OS share sheet with a working desktop fallback.

Recommendation: implement **P1 + P2** as described. Do **not** add an image pipeline, temporary public links, or the WhatsApp Business API — none are needed to reach the target flow, and each adds cost, surface area, or a new failure mode.

---

## 11. Implementation addendum (P1–P3 shipped)

Implemented as recommended, with one finding that changed the design.

### 11.1 `AbortError` is ambiguous — platform gating is required

Chrome throws `AbortError` for **both** a user closing the share sheet and a desktop share sheet that has no handler. After the fact the two are indistinguishable, so "treat AbortError as cancel" silently did nothing on Windows.

The shipped helper therefore decides by platform before attempting native share:

```
isMobileDevice() = android|iphone|ipod UA  OR  (ipad|macintosh UA AND maxTouchPoints > 1)
native share attempted only when: mobile AND canShare AND share AND isSecureContext
```

Windows/Edge always take the download + `wa.me` fallback, which is what they need anyway.

### 11.2 Decision matrix, verified against the real module

Bundled `share-invoice.ts` and exercised it in a browser with mocked capabilities and user agents:

| Scenario | Outcome | Download | Chat opened |
| --- | --- | --- | --- |
| Mobile, user cancels sheet | `cancelled` | 0 | 0 |
| Windows (native share never attempted) | `fallback` | 1 | 1 |
| No `navigator.share` | `fallback` | 1 | 1 |
| HTTP/LAN (insecure context) | `fallback` | 1 | 1 |
| PDF returns 403 | `failed` | 0 | 0 |

All five matched expectations. Cancel produces no side effects.

### 11.3 Shipped surfaces

| Entry point | Behaviour |
| --- | --- |
| POS `ReceiptDialog` | "Share Invoice" → shared helper |
| `DocumentActions` (sale print toolbar) | "Share Invoice" when `pdfUrl` exists |
| `SaleDetail` sticky bar | "Share" button, gated by `sales.print_invoice` |
| Purchase bill / payment receipt | Unchanged: message-only WhatsApp, no PDF route exists |

### 11.4 Deliberately not done

- No image receipt generation, no temporary public links, no WhatsApp API.
- No new dependencies.
- Purchase/payment documents keep their message-only sharing; adding a PDF route there was out of scope.
