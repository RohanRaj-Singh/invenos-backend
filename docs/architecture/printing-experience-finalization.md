# Invenos — Printing Experience Finalization (Implementation Brief)

**Status:** Implementation brief. Approved by the December 4 UI/UX audit review.
**Supersedes:** nothing — this brief *implements* the findings of two completed audits. Do not re-audit; verify and build.
**Reference documents:**
- `docs/audits/document-printing-system-audit.md` (functional audit — findings F-1…F-19)
- `docs/audits/printing-ui-ux-audit.md` (UI/UX audit — findings F-U1…F-U13)

**Expected result:** one coherent printing experience built on the existing printing domain — not a new subsystem, not relabelled buttons.

---

## 0. Working method

1. **Baseline first.** Record branch, HEAD and `git status`. The audits were performed at HEAD `2eddb1c` on `variation/clothing-erp` with extensive uncommitted work; HEAD may have moved. Verify the audit findings still match the current source before changing anything — current code is authoritative.
2. **Implement in the phase order below.** After each phase: run focused tests, generate actual PDFs, inspect output, review the diff, fix defects, then continue.
3. **Do not** reset, stash, checkout, discard uncommitted work, or commit unless explicitly asked.
4. **Do not** install dependencies. Everything required exists (Playwright for browser acceptance, React/Inertia, DomPDF, GD).
5. **Do not** create a second rendering pipeline. `DocumentRenderService`, `PrintProfileService`, `PdfRenderer`, `PdfPaper`, the Blade templates, the React print components and `share-invoice.ts` are authoritative — extend their integration.

---

## 1. Non-negotiable invariants

**A. Printing must be predictable.** A control labelled Print opens a printable surface and invokes the browser print experience. Download downloads. Share shares. No Print-labelled control may deliver a `Content-Disposition: attachment` response, and no Download-labelled control may open a viewer.

**B. The preview preserves real paper proportions.** Never squeeze an A4 document into a phone screen and reflow it. Render at true millimetre dimensions and scale visually.

**C. Profile selection is transparent.** Even with exactly one profile, its name is visible on every document surface. With multiple profiles, selection is available on all breakpoints.

**D. The rendering foundation is not compromised.** One profile-resolution path, one branding source, snapshot financial values only, no duplicated currency/formatting logic.

---

## 2. Phase 1 — Print actions that actually print (Critical)

### 2.1 The defect

All seven PDF endpoints return `$pdf->download()` (`Content-Disposition: attachment`). Five Print-labelled controls open those URLs directly and silently download files:
- `ReceiptDialog` → "Print Receipt" → `/sales/{id}/receipt-pdf`
- `PurchaseBill` success dialog → "Print Bill" → `/purchases/{id}/pdf`
- `SaleReturnDetail` → "Print" → `/returns/{id}/pdf`
- `PurchaseReturnDetail` → "Print" → `/returns/{id}/pdf`
- Any other flow opening a PDF URL from a Print-labelled control (trace to confirm — search `window.open` + `/pdf`).

### 2.2 Required work

1. **POS receipt print page.** New Inertia page `ReceiptPrint` (route `/sales/{id}/receipt-print`, permission `sales,printInvoice`) mirroring the `SalePrint` pattern: server-resolved pos-receipt context from `DocumentRenderService`, `PrintLayout` (true mm width, roll styling), receipt-shaped body matching `thermal-receipt.blade.php` structure, and a `DocumentActions` toolbar wired with `pdfUrl` (receipt PDF), receipt-profile list, profile switching, Print (browser dialog), Download, Share (the receipt PDF itself — currently share sends the invoice) and Close.
2. **Return print pages.** The same pattern for sale returns and purchase returns (`/sales/returns/{id}/print`, `/purchases/returns/{id}/print` or a shared route per the existing controller layout) rendering the `return-document` context. Reuse one shared print-page shell if it removes duplication; separate pages following `SalePrint` are equally acceptable — do not over-abstract.
3. **Rewire the five Print controls** to navigate (Inertia `router.visit` / `<Link>`) to the corresponding print page — never to a PDF endpoint. The purchase success dialog routes to the existing `/purchases/{id}/print`.
4. **Endpoint dispositions.** Keep `download()` on every endpoint reachable from a control labelled Download (DocumentActions "Download PDF", share fallbacks). Any endpoint that remains reachable by a Print label must `stream()` instead. Audit the final route table: **no Print-labelled control may resolve to an attachment response.**
5. **POS share.** `ReceiptDialog`'s share may keep sending the invoice PDF, but the receipt print page's Share must offer the receipt PDF.

### 2.3 Phase 1 acceptance

- Every Print-labelled control opens a printable surface and the browser print dialog is one click away.
- `curl -I` (or test response assertions) on every endpoint reachable from a Print label shows `inline` or a page — never attachment.
- Receipt print page shows the profile name; with ≥2 receipt profiles, selection works and changes the rendered context (`profile_id` round-trip).
- `ReceiptDialog`'s Close/back-navigation no longer lands on `about:blank`.
- Existing tests for the PDF endpoints still pass (disposition assertions updated where a response legitimately changed).

---

## 3. Phase 2 — Two-pane printing workspace (High)

### 3.1 The defect

`resources/js/Pages/Company/Settings/Printing.tsx` stacks branding → type cards → profile list → editor → preview in one column. Configuring requires change → scroll → verify → scroll back.

### 3.2 Required work

1. **Desktop (≥1024 px): two panes.** Left: configuration (branding card may stay full-width above, or move into the left pane — choose during implementation and keep it consistent). Right: **sticky live preview** (`position: sticky; top: …; max-height: calc(100vh - …)` with internal scroll) so the preview never leaves the viewport while navigating settings. The existing debounced fetch pipeline (350 ms, sequence-guarded) is the update mechanism — do not rebuild it.
2. **Mobile (<1024 px): Edit / Preview segmented switch** (reuse the app's existing mobile patterns, e.g. the payment outcome segmented control style). The switch must **preserve the unsaved draft** — the draft already lives in parent state; the switch toggles visibility only. No page reload, no state reset.
3. **Dirty-state guard (F-U3).** Track dirtiness (draft ≠ last saved snapshot). Switching document type, pressing Discard, or navigating away with unsaved changes shows the existing `ConfirmDialog` ("Discard unsaved changes?"). Saving clears the dirty flag.
4. **Branding refresh (F-U2).** `BrandingCard`'s logo and identity save handlers call the existing `refreshPreview` in their `onSuccess`, so the preview reflects the new branding within the debounce window.

### 3.3 Phase 2 acceptance

- At 1366×768: editor controls and preview both visible without scrolling the page; toggling any visibility key updates the preview without scrolling.
- On 390 px: Edit/Preview switch works, draft survives switching, and the preview reflects the draft.
- Leaving the editor with unsaved changes always asks; saving never asks.
- Uploading a logo updates the preview automatically.

---

## 4. Phase 3 — Preview honesty, scaling, profile transparency (High)

### 4.1 Required work

1. **F-U1: "Latest real" honesty.** `PrintSettingsController::preview` — when `real=1` and no record exists, return the sample payload plus `real_available: false`. The frontend keeps the **Sample** badge and shows "No {document type} recorded yet". The "Actual document" badge may only render when a real record was actually returned.
2. **F-U6: true-proportion preview.** `PreviewDocument` renders the paper at true mm size inside a fixed frame; on viewports narrower than the paper, apply a CSS `transform: scale()` (with `transform-origin: top left` and a wrapper sized to the scaled dimensions) so the **content layout stays identical to print** — only visually smaller. Provide an explicit zoom control (fit / 100%) on small screens. Never let `max-width` reflow the paper content.
3. **F-U8: profile transparency on print pages.** `DocumentActions` — when ≤1 profile exists, render a read-only "Profile: {name}" chip instead of hiding the control. With ≥2, keep the selector (all breakpoints — already fixed). The chip derives from the resolved context (`profile_name`).
4. **F-6 honesty (carry-over):** page guides are labelled "approximate" in the UI, or removed if the scale work makes them misleading.

### 4.2 Phase 3 acceptance

- A company with no sales sees an honest empty state under "Latest real" — never a zero-filled document labelled actual.
- At 390 px, an A4 preview is scaled, not reflowed: text breaks identically to the 1440 px rendering.
- Every print page and the receipt print page name the active profile.

---

## 5. Phase 4 — Bulk, accessibility, polish (Normal)

1. **F-U5: bulk profile support.** The bulk toolbars in `SalesList`/`PurchasesList` gain a profile picker (populated from the type's profiles, default preselected) whose `profile_id` rides the existing POST. Server support already exists. Preserve the `busy` guards and error toasts.
2. **F-U7: touch targets.** Profile-row actions reach 44 px on touch breakpoints (larger buttons or an overflow action menu using existing mobile primitives).
3. **F-U11: accessibility.** `aria-label` on every icon-only button (workspace rows, DocumentActions); `aria-live="polite"` on the preview container so preview refreshes are announced; verify label-input association in the profile editor.
4. **F-U12: profile-switch feedback.** While a print-page profile switch is in flight, the selector disables and shows a spinner; completes restores.
5. **Popup-blocker resilience.** Every `window.open` call checks its return value; on `null`, show a toast with a manual link instead of failing silently.

### Phase 4 acceptance

- Bulk PDF honours the picked profile (MediaBox verification like the December tests).
- Automated accessibility pass: no icon-only control without an accessible name; preview changes announced.
- No silent failures from blocked popups.

---

## 6. Browser-level acceptance (explicit — the audits could not cover this)

Use the installed Playwright setup (`tests/e2e/`). Add a spec that runs against a seeded company and covers:

1. **Print invocation:** on each print page, stub `window.print` via `addInitScript` and assert the page's Print button calls it exactly once.
2. **No attachment behind Print labels:** intercept network responses for every print navigation and assert none carries `Content-Disposition: attachment`.
3. **Popup blocker:** `context.grantPermissions` unavailable → override `window.open` to return `null` and assert the fallback toast appears.
4. **Responsive sweep:** 1440×900, 1366×768, 768×1024, 390×844, 360×800 — workspace and one print page each; assert no horizontal page overflow (the scaled preview frame excepted), preview visible without page scroll on desktop, Edit/Preview switch works on mobile.
5. **Preview reactivity:** toggle two visibility keys and change the title; assert the preview markup updates without reload.
6. **Real-data honesty:** with zero returns seeded, "Latest real" on purchase-return shows the sample badge, not "Actual document".

Screenshots per viewport go to `storage/screenshots/` (already gitignored-adjacent; do not commit unless asked).

---

## 7. Regression and output verification (every phase gate + final)

**Backend suites:** `tests/Feature/Printing`, `Branding`, `Company`, `Settings`, `Sales`, `Purchases`, `Payments` — plus the full suite at the end. Baseline to preserve: 866 passed / 3 pre-existing failures (SalesTest cascade expectation, ExampleTest root-route 302, ProfileTest deletion) — these three must remain the *only* failures.

**Generated-PDF matrix (byte-level, same method as the audits — real records, synthesized contexts, scratchpad output, no DB writes):**

| Probe | Assert |
|---|---|
| A4 invoice with logo | MediaBox 210×297 mm; ≥1 `/Subtype /Image`; centred per profile |
| A5 invoice, centred logo | 148×210 mm; embedded image |
| 80 mm + 80 mm(3in) receipt | 80 mm wide; 1 page; embedded image |
| 58 mm + 58 mm(2in) receipt | 58 mm wide; 1 page; embedded image |
| Long wrapped receipt (30 items, long names, 58 mm) | 1 page; height ≈ wrap-aware estimate; totals present |
| Purchase bill A4 | 210×297; embedded image |
| Sales return + purchase return | dimensions per profile; embedded image |
| Payment receipt A4 + 2in | dimensions; embedded image |
| Visibility probe | hidden subtotal absent; barcode column per profile |

**Frontend:** `npx tsc --noEmit` clean; `npm test` (80/80); `npm run build` succeeds.

---

## 8. Definition of done

1. Every Print-labelled control opens a printable surface; zero attachment responses behind Print labels.
2. POS receipt has a print page with profile selection, print, download and receipt-share.
3. Workspace shows config and preview simultaneously on desktop; Edit/Preview switch preserves drafts on mobile.
4. Branding saves refresh the preview; dirty navigation always confirms.
5. "Latest real" never misrepresents; mobile preview keeps true proportions; active profile always named.
6. Bulk PDF honours selected profiles; icon controls accessible; no silent popup failures.
7. Full backend regression at baseline; Playwright acceptance spec green; tsc/build/JS tests green.
8. Final report: findings addressed (by F-U/F- id), files changed, legacy settings retired, PDF verification table, test results, browser-acceptance results, remaining product decisions (tax/shipping model work; report/expense document types).

---

## 9. Out of scope

Report and expense printing as document types (product decision). Transaction tax / shipping (needs model work first). Any redesign of the printing domain services. New dependencies. Migrations.
