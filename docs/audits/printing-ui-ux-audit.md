# Invenos — Printing System UI/UX & Workflow Integrity Audit

**Status:** Audit-only. No code, schema, or data changes made.
**Date:** 2026-12-04
**Branch:** `variation/clothing-erp` · **HEAD:** `2eddb1c42624efa65ca667e60a1f7f80b4e4141e` (unchanged since the December 4 functional audit; all remediation work present as uncommitted changes)
**Method:** Call-path tracing of every print/share/download control across the application, HTTP-level inspection of every document endpoint (`Content-Disposition`, paper geometry), source-level tracing of the settings editor and preview data flow, and the functional-PDF evidence generated in the December 4 audit (same working tree). **Interactive browser automation was not run** — every finding below is code-verified or PDF-byte-verified; items that require a human at a browser (print-dialog rendering, screen-reader behaviour) are explicitly marked *unverified* in §I.

---

## A. Executive Summary

**Honest assessment: the printing system is functionally strong and visually professional, but the moment of printing — the single click the whole system exists for — is broken in most places a user actually presses "Print".**

- **Functionally:** profiles, branding, paper formats, visibility settings and PDF output all work and are company-scoped. The December remediation gave the system real teeth (embedded logos, correct paper geometry, reactive preview).
- **The critical workflow failure:** of the seven PDF endpoints, **all seven return `Content-Disposition: attachment`** (`$pdf->download()`). Five user-facing buttons labelled "Print" (POS receipt dialog, purchase success dialog, both return detail pages, and implicitly any flow that opens a PDF URL) therefore **silently download a file into a new blank browser tab**. No print dialog, no preview, no confirmation — the user's receipt "prints" by landing in their Downloads folder. This is the single biggest usability failure in the system and it is one line per endpoint (`download()` vs `stream()`).
- **The settings workspace works but is not a workspace.** The profile editor and its live preview are stacked vertically in one scrolling column: on a 1366×768 laptop, changing a toggle and seeing the result requires a full viewport scroll. The brief's target layout (config left, preview right, both persistent) does not exist and is achievable with the current components.
- **Two misleading-preview defects:** the "Latest real" badge shows **sample/empty data labelled as an actual document** when a company has no records of that type, and branding changes (logo/name) never reach the already-rendered preview until a manual reload.
- **Silent data loss in the editor:** switching document type or pressing Discard while editing discards all changes with no confirmation.

Ready for ordinary business users? **Not yet** — a cashier pressing "Print Receipt" at a counter gets a downloaded file. Everything else is recoverable polish.

---

## B. Existing Architecture and User Flow

**Settings → preview → PDF relationship (verified):**

```
Printing & Documents workspace (/company/settings/printing)
  ├─ BrandingCard          → PUT /company/settings (business group), logo POST/DELETE
  ├─ Document type cards   → setActiveType (client state)
  ├─ Profile list          → CRUD via /company/settings/printing/profiles/*
  ├─ ProfileEditor (draft) → debounced fetch GET /printing/preview/{type}?config[…]=…
  │                          (350 ms; stale responses discarded by sequence counter)
  └─ PreviewDocument       → renders the fetched resolved context (sample | latest real)

Print pages (React, one per sheet document)
  SalePrint / PurchasePrint / PaymentPrint / StockPrint
  ├─ Server-resolved `document` context (DocumentRenderService)
  ├─ DocumentActions: Print (window.print), Share (capability ladder), Download, profile selector
  └─ PrintLayout: injects @page size from the profile; paper drawn at true mm width

PDF endpoints (Blade + DomPDF) — all 7 return $pdf->download() (attachment)
  /sales/{id}/pdf  /sales/{id}/receipt-pdf  /sales/bulk/pdf
  /purchases/{id}/pdf  /purchases/bulk/pdf
  /returns/{id}/pdf  (+ /sales/returns/{id}/pdf)  /payments/{id}/pdf
```

**The pipeline is single-source**: every page and endpoint consumes `DocumentRenderService`; no renderer resolves its own profile (re-verified — 10 call sites traced). The problem is not resolution; it is **what happens after the user clicks**.

---

## C. Complete Document Action Matrix

Verified by tracing each control to its endpoint and reading the controller's response type. "PDF open" = browser PDF viewer; "Download" = file saved to disk.

| Document | Entry point | In-app preview | PDF generation | Print action | Download | Share | Profile selection |
|---|---|---|---|---|---|---|---|
| Sales invoice | SaleDetail → Print | ✔ print page | ✔ `/sales/{id}/pdf` | **✔ browser dialog** (print page) | ✔ Share menu | ✔ native/WhatsApp | ✔ selector (>1 profile) |
| Sales invoice (bulk) | SalesList toolbar | ✘ | ✔ `/sales/bulk/pdf` | ⚠ blob viewer in new tab (no dialog) | via Share fallback | ✔ | **✘ UI doesn't send `profile_id`** (server accepts it) |
| POS receipt | SaleBill → ReceiptDialog | ⚠ static summary card only | ✔ `/sales/{id}/receipt-pdf` | **✘ labelled Print, actually downloads** | (is a download) | ✘ receipt itself not shareable | **✘ no choice at checkout** |
| Sales return | SaleReturnDetail → Print | ✘ | ✔ `/returns/{id}/pdf` | **✘ labelled Print, actually downloads** | (is a download) | ✘ | ✘ (default only) |
| Purchase bill | PurchaseDetail → Print | ✔ print page | ✔ `/purchases/{id}/pdf` | **✔ browser dialog** (print page) | ✔ | ✔ | ✔ selector |
| Purchase bill (quick) | PurchaseBill success dialog | ⚠ static summary | ✔ `/purchases/{id}/pdf` | **✘ labelled Print, actually downloads** | (is a download) | ✘ | ✘ |
| Purchases (bulk) | PurchasesList toolbar | ✘ | ✔ `/purchases/bulk/pdf` | ⚠ blob viewer | via Share fallback | ✔ | ✘ UI |
| Purchase return | PurchaseReturnDetail → Print | ✘ | ✔ `/returns/{id}/pdf` | **✘ labelled Print, actually downloads** | (is a download) | ✘ | ✘ |
| Customer/supplier payment | PaymentsList → Print | ✔ print page | ✔ `/payments/{id}/pdf` | **✔ browser dialog** (print page) | ✔ (added in remediation) | ✔ | ✔ selector |
| Stock report | Reports → Stock Print | ✔ print page | — (browser print) | ✔ browser dialog | ✘ | ✘ | n/a (report context) |
| Other 11 reports | ReportToolbar | ✘ | — | ⚠ screen print (report CSS, no document branding) | some CSV | ✘ | n/a |
| Expense | ExpenseDetail | ✘ | — | ⚠ screen print | ✘ | ✘ | n/a |

**Count:** 5 of the user-facing controls labelled "Print" or "Print Bill/Receipt" deliver a download, not a print experience. The two print pages (sale, purchase) and payment page are the only places printing works as expected.

---

## D. Settings UX Findings

Verified in `resources/js/Pages/Company/Settings/Printing.tsx` and `Category.tsx`.

1. **Editor and preview are not visible together (P2).** Everything renders in one `space-y-6` column inside `max-w-7xl`: branding card → 6 type cards → profile list → editor → preview. At 1366×768 the preview sits roughly two viewport-heights below the visibility toggles. The brief's side-by-side target (config left, preview right) is not present; the existing `grid gap-4 sm:grid-cols-2` patterns in the same file show it is achievable without new components.
2. **"Profile" vs "document type" vs "paper format" vocabulary is implicit (P3).** The type cards say "profile(s) · category"; nothing explains that a profile *binds* a type + paper + layout + visibility. A first-time user cannot predict that creating an "A5 Invoices" profile changes what `/sales/5/pdf` produces. The workspace header text ("Choose the paper, the layout and what appears…") is the only explanation.
3. **Legacy-entry confusion resolved but discoverability of the new home is shallow (P3).** The sales settings page now links to the workspace, but the workspace itself is not linked from the General settings business card where users edit their address/logo today — two homes for branding (General page and BrandingCard) without cross-links.
4. **Default-profile semantics are invisible at print time (P2).** The workspace shows a "(default)" badge; the print page shows a selector **only when a type has ≥2 profiles**. With exactly one profile, neither the print page nor the workspace explains that this single profile governs every PDF. A user cannot answer "which profile produced this?"
5. **Branding lives in two places (P3).** General settings edits `business.*` fields; the workspace BrandingCard edits the same fields. Both save correctly (same endpoint), but neither links to the other; a user who set their address in General will not know the workspace also shows an editable copy.
6. **No explanation of what happens with zero profiles (P3).** The empty state ("No profiles yet — printing falls back to A4…") is good, but nothing says the fallback also applies per-type after deletion, or that the synthesized default never appears in the list.
7. **Positive:** visibility toggles are grouped (identity/transaction/items/financials/footer), all 34 schema keys are exposed, thermal signature suppression is explained inline, and every control persisted in the previous remediation affects real output (verified there).

---

## E. Live Preview Findings

Data flow: `setDraft` → `refreshPreview` (350 ms debounce) → `fetch GET /preview/{type}?config[…]=…` → `setPreview` (sequence-guarded). Traced per setting:

| Setting | Preview updates | Via | Correct? |
|---|---|---|---|
| Document title / header / footer / terms | ✔ | debounced draft fetch | ✔ |
| All 34 visibility toggles | ✔ | debounced draft fetch | ✔ |
| Paper size / layout / custom dims | ✔ | debounced draft fetch (paper dims change the preview frame) | ✔ |
| Logo width / alignment | ✔ | debounced draft fetch | ✔ |
| Profile switch (selector / eye icon) | ✔ | explicit load, sequence-guarded | ✔ |
| Sample ↔ Latest real toggle | ✔ | explicit load | **✘ see F-U1** |
| Business name / address / phone / email / website / NTN (BrandingCard) | **✘ stale until manual reload** | router.put only; no preview refresh call | **F-U2** |
| Logo upload / crop / remove | **✘ stale** | same | **F-U2** |
| Unsaved draft preserved when switching type | **✘ discarded silently** | `setActiveType` → `setEditing(null)` | **F-U3** |
| Editing draft vs saved profile distinguishable | ✔ editor header names the profile | — | ✔ |
| Sample data distinguishable from real | **✘ see F-U1** | — | — |
| Preview reload after Save | shows the just-saved state (draft stays applied until editing closes; close resets to stored profile) | — | ⚠ acceptable, no feedback gap |

**F-U1 (P2) — "Latest real" can show an empty document labelled "Actual document".**
`PrintSettingsController::latestTransaction()` returns `null` when the company has no records of the requested type; the controller then emits `transaction: null` and no `sample`. The frontend (`Printing.tsx:229`) falls back to `{}` and the badge (`:477`) renders "Actual document" because `preview.real` is set — so the user sees a receipt-shaped frame of zeros labelled as their real document.
*Fix:* when `transaction` is null, return the sample payload with a flag (`real_available: false`); the frontend keeps the Sample badge and can show "no {type} recorded yet".

**F-U2 (P2) — Branding changes never reach the rendered preview.**
`BrandingCard` saves via `router.put` / `router.post` and shows a toast; nothing calls `loadPreview`. The preview keeps the branding fetched before the change until the user switches type/profile or reloads. A user who uploads a new logo and looks at the preview sees the **old** logo — directly undermining "what I see is what prints".
*Fix:* call the existing `refreshPreview` in the save handlers' `onSuccess` (the preview fetches branding from the server, so one line each).

---

## F. Preview-to-PDF Differences

Same resolved context on both sides (single-source resolution verified). Material differences found:

1. **Typography and structure (P2, structural).** The preview renders React components; the PDF renders Blade templates. For sale/purchase/payment documents the content matches (verified via the December remediation tests) but type sizes, rule weights and spacing differ — e.g. preview uses Tailwind `text-[10px]` and rounded badges; the PDF uses `DejaVu Sans 11px` with `.badge` padding. Acceptable as "faithful representation", but the POS receipt was the exception and received a dedicated `ReceiptPreviewBody` in remediation; the **sales/purchase/payment previews still use different markup than their PDFs**.
2. **Paper scaling on mobile (P2).** `PreviewDocument` sets `width: Xmm; maxWidth: '100%'`. On a 390 px phone, a 210 mm (~794 px) A4 preview is compressed to the container, so **text re-wraps and the preview no longer represents the paper** — the exact fidelity problem the brief warns about. An 80 mm roll (~302 px) fits and stays true-size. *Fix:* render at true mm and scale visually (`transform: scale()` inside `overflow-x-auto`) so dimensions stay honest.
3. **Page guides are decorative (P3, documented in code).** Guides mark page heights (ceil of 1400 mm ÷ height), not computed breaks. The PDF's actual break positions are not predicted. Communicated in the code comment; acceptable if labelled "approximate".
4. **Browser print vs PDF output differ by engine (P3).** The print pages print through the browser (`@page size` respected; Chrome honours it, Firefox ignores custom sizes) while the download endpoint renders via DomPDF (DejaVu embedded, different hyphenation/justify). Two engines, one config — inherent to the architecture, but it means the printed page from a print page and the downloaded PDF will never be pixel-identical. Documented, not fixable without dropping one path.
5. **Verified equal:** logo presence/width/alignment (Blade now reads the same config), visibility toggles (byte-verified in the December tests), paper dimensions (MediaBox-verified), thermal structure (dedicated preview body), footer/terms presence.

---

## G. Printing Workflow Findings

**The Print-button matrix (verified at HTTP level):** every PDF endpoint returns `$pdf->download(...)` → `Content-Disposition: attachment`.

| Control | What the label promises | What actually happens | Verdict |
|---|---|---|---|
| Sale detail → Print | print the invoice | print page → browser dialog | ✔ |
| Purchase detail → Print | print the bill | print page → browser dialog | ✔ |
| Payment → Print | print the receipt | print page → browser dialog | ✔ |
| POS ReceiptDialog → **Print Receipt** | print the customer's receipt | `window.open('/sales/{id}/receipt-pdf')` → **file downloads; blank tab closes** | **F-U4 (P1)** |
| PurchaseBill success → **Print Bill** | print the recorded bill | `window.open('/purchases/{id}/pdf')` → **downloads** | **F-U4 (P1)** |
| Sale/Purchase return detail → **Print** | print the credit/debit note | link → `/returns/{id}/pdf` → **downloads** | **F-U4 (P1)** |
| DocumentActions → **Download PDF** | download | downloads | ✔ correctly labelled |
| SalesList/PurchasesList → bulk print | print selected | blob URL in new tab → **browser PDF viewer**, user must find the browser's own print button; no dialog | F-U5 (P2) |

**F-U4 (P1) — Five "Print" buttons silently download files.**
A cashier finishes a sale, presses Print Receipt, and the receipt lands in `Downloads/` while a blank tab flashes. Nothing on screen tells them where the file went or how to print it. Root cause is one line per endpoint: `download()` instead of `stream()`.
*Correction (minimal, no architecture change):* endpoints opened with print intent (`receipt-pdf`, `/purchases/{id}/pdf`, `/returns/{id}/pdf`) should `stream()` (inline viewer, browser print button one click away) — or better, open the corresponding **print page** where the profile selector and actions already exist. Keep `download()` for the actions labelled Download.
*Wider gap:* the POS receipt has **no print page at all** — the only in-app receipt "preview" is the static summary in `ReceiptDialog`, and there is **no profile choice at checkout** (the default receipt profile always applies). A receipt print page mirroring `SalePrint` (profile selector, print, share) would close both gaps.

**F-U5 (P2) — Bulk print opens a viewer, not a dialog, and offers no profile.** `openPdfBlob` blob-URL opens the browser viewer (fine), but there is no loading dialog, no profile choice (server accepts `profile_id`; the lists never send one), and on popup-blocked browsers the tab is silently swallowed (blob URLs generally bypass blockers, but the `noopener` window.open return value is discarded, so failure is invisible).

**What's missing per document type (controls the brief asks about):**
- POS receipt: print page / profile choice / share-of-receipt (Share currently sends the *invoice* PDF).
- Returns: print page (currently download-only), share.
- Purchase quick-print: route into the existing print page.
- All print pages: a visible "printing with profile X" indicator when only one profile exists (selector hides at ≤1).

**Context preservation (verified):** print pages open in the same tab via `router.visit`; Close uses `history.back()` — context preserved. Profile switching uses `router.get(..., preserveScroll)` — context preserved, no tab churn.

---

## H. Responsive Findings

Code-verified against Tailwind breakpoints; **not visually confirmed in a browser** (marked unverified where relevant).

| Width | Findings |
|---|---|
| 1440×900, 1366×768 | Workspace usable but editor/preview never side-by-side (D-1). Profile rows: 5 icon buttons of 32 px cluster tightly at the right edge — no overlap, but small targets. |
| 768×1024 (tablet) | Grids collapse to `sm:` single/two-column correctly. Preview at true mm width fits. Editor usable. |
| 390×844 / 360×800 (mobile) | **A4 preview is compressed, not scaled (F-U6, P2)** — `maxWidth: '100%'` squeezes 210 mm into ~350 px, so line breaks differ from print. 80 mm previews fit true-size. Profile-row action buttons (32 px, five in a row) fall below the 44 px touch-target guideline (F-U7, P3). Print page: profile selector now visible on mobile (remediation), truncates at `max-w-[9rem]` — long profile names truncate acceptably. DocumentActions buttons keep icon-only labels on mobile — taps OK, discoverability relies on icons (P3). |

**Reuse check:** the app already has `ResponsiveSheet`/mobile primitives (from the POS work). The editor's mobile preview problem and the profile-row actions are the two places those patterns should be applied — no new component system needed.

---

## I. Reliability Findings

Verified by code trace; browser-interaction items marked unverified.

1. **Duplicate-click safety (verified):** bulk list actions guard with `busy` state and disable while in flight; profile save disables its button (`busy`); logo upload disables. The print page's **profile switch has no in-flight guard or spinner** — double-changing the select fires two `router.get`s; last-write-wins server-side, but the UI gives no feedback (P3).
2. **Stale-response protection (verified):** preview fetches carry a sequence counter; only the newest response paints. ✔
3. **Error states (verified):** preview failure → toast, previous preview remains (labelled). Bulk PDF failure → toast. Save failures → inline `form.errors` mapping where present; profile save surfaces the first backend error string. Adequate; no inline error panel on the preview itself (P3 polish).
4. **Empty state (verified, defective — see F-U1):** "Latest real" with no records shows an empty frame labelled "Actual document".
5. **Popup blockers:** all `window.open` calls are synchronous within user gestures (not awaited) — blockers generally permit them; the bulk path uses blob URLs. The return value of `window.open` is never checked, so a blocked popup fails silently (P3).
6. **Keyboard navigation (unverified):** controls are native `<button>/<select>/<input>` in label associations — traversable in principle; no `aria-label` on icon-only buttons (only `title`, inconsistently announced) — P3.
7. **Screen readers (unverified):** preview has no live region; a sighted user sees the spinner, an SR user gets no announcement of preview updates (P3).
8. **Company isolation through the UI (verified):** workspace, preview and all endpoints resolve through the active company; foreign `profile_id` is ignored server-side (tested). No leakage path found in the UI layer.
9. **Browser back (verified by design):** print pages are normal Inertia visits; back returns to the detail page. ReceiptDialog's PDF tab is separate; its Close button is `history.back()` from a fresh tab → may land on `about:blank` (P3 quirk; fixed naturally once F-U4 routes receipts through a print page).

---

## J. Prioritized Issue Register

| ID | Issue | Affected area | Severity | User impact | Root cause | Recommended direction |
|---|---|---|---|---|---|---|
| F-U4 | "Print" buttons download files instead of printing | POS ReceiptDialog, PurchaseBill success dialog, both return detail pages | **P1** | Cashier cannot print a receipt at the counter; file lands in Downloads with no explanation | All 7 PDF endpoints use `$pdf->download()`; quick actions open those URLs directly | `stream()` for print-intent endpoints or route to print pages; add a POS receipt print page |
| F-U1 | Empty preview labelled "Actual document" when no records | Workspace preview (Latest real) | P2 | User believes their real receipt is blank | Controller returns `transaction: null`; frontend badge keys off the flag, data off the fallback | Return `real_available` flag; keep Sample badge + explanatory empty state |
| F-U2 | Branding changes never refresh the preview | BrandingCard → PreviewDocument | P2 | User sees the old logo/name and distrusts the preview | Save handlers don't call `refreshPreview` | Call refresh in both save `onSuccess` handlers |
| F-U3 | Silent loss of unsaved profile edits | Workspace (type switch, Discard) | P2 | A half-configured profile vanishes without warning | `setActiveType`/`onDiscard` reset state unconditionally | Confirm-on-dirty (existing ConfirmDialog component) |
| D-1 | Editor and preview not simultaneously visible | Workspace layout | P2 | Change-then-scroll-then-verify loop; slow configuration | Single-column stacking | Two-pane desktop layout (config left / preview right, preview sticky); mobile tab/segmented switch reusing mobile primitives |
| F-U6 | Mobile A4 preview is reflowed, not scaled | PreviewDocument | P2 | Preview breaks differently than print on phones | `maxWidth: '100%'` overrides true mm width | True-mm container + CSS `transform: scale()` |
| F-U8 | No visible active-profile indicator when ≤1 profile | Print pages | P2 | User can't tell which profile produced the document | Selector hidden at `profiles.length ≤ 1`; no label fallback | Always show profile name (readonly text when 1) |
| F-U9 | No profile choice at POS checkout | ReceiptDialog | P2 | Business with 2 receipt profiles can't pick at the counter | Quick action bypasses print page | Receipt print page with selector (depends on F-U4) |
| F-U5 | Bulk print: viewer-only, no profile, silent popup failure | Sales/Purchases lists | P2/P3 | No control before print; profile selection server-only | Lists never send `profile_id`; `window.open` unchecked | Send selected/默认 profile; check `window.open` result with fallback toast |
| F-U7 | 32 px icon-button touch targets in profile rows | Workspace profile list | P3 | Fiddly on phones | `size-8` buttons | 44 px targets or a row action menu on mobile |
| F-U10 | Preview reflow/typography differs from PDF outside receipts | Sheet previews | P3 (accepted) | Minor visual mismatch | Two renderers (React/Blade) | Accepted as representation; keep receipt/payment dedicated bodies |
| F-U11 | Icon-only buttons rely on `title`; no aria-labels; no preview live-region | Workspace + DocumentActions | P3 | Screen-reader users get incomplete announcements | Missing ARIA attributes | `aria-label` on icon buttons; `aria-live="polite"` on preview container |
| F-U12 | No in-flight feedback on print-page profile switch | DocumentActions / print pages | P3 | Double-switch confusion | No busy state on switch handler | Disable select + spinner while pending |
| F-U13 | ReceiptDialog PDF tab Close lands on about:blank | ReceiptDialog | P3 | Dead tab after viewing | New-tab PDF + `history.back()` in dialog | Resolved naturally by F-U4 print page |

---

## K. Proposed Implementation Phases

**Phase 1 — Make every Print button print (F-U4, F-U13, F-U9).**
*Components:* `DocumentPdfController` (3 endpoints → `stream()`), `ReceiptDialog`, `PurchaseBill`, return detail pages; new `ReceiptPrint` page (React) + `SaleController::printReceipt` reusing the pos-receipt context.
*Dependencies:* none (profiles/branding already resolve).
*User improvement:* every Print control leads to a printable surface with Print/Download/Share/Close; POS gains profile choice.
*Acceptance:* no `Content-Disposition: attachment` on any endpoint reached from a control labelled Print; receipt page exposes selector, print, download, share; back-navigation returns to the dialog's origin.
*Regression risks:* `download()` semantics relied on by `DocumentActions` Download (keep those endpoints/labels); bulk blob flow untouched.

**Phase 2 — Workspace as a two-pane workspace (D-1, F-U3, F-U2).**
*Components:* `Printing.tsx` layout (desktop grid `lg:grid-cols-[minmax(380px,420px)_1fr]`, sticky preview column; mobile segmented Edit/Preview switch preserving draft state), `BrandingCard` save handlers call `refreshPreview`, dirty-check before type switch/Discard.
*Dependencies:* existing debounced preview fetch; `ConfirmDialog` component.
*Improvement:* toggle-to-see loop becomes immediate; no silent loss.
*Acceptance:* at 1366×768 both panes visible without scrolling; dirty switch prompts; branding save updates the preview within the debounce window.
*Risks:* sticky/scroll interplay with the page header; draft key must survive pane switching (state lives in the parent — already does).

**Phase 3 — Preview honesty (F-U1, F-U6, F-U8).**
*Components:* `PrintSettingsController::preview`, `Printing.tsx` badge/empty-state, `PreviewDocument` scaling wrapper, `DocumentActions` profile label.
*Improvement:* preview never misrepresents data or paper; users can always name the active profile.
*Acceptance:* no-records company sees Sample badge + "no records yet"; mobile preview shows true proportions via scale control; print pages show "Profile: X" when the selector is hidden.
*Risks:* scale wrapper affects the mm-width container — must scale the outer frame, keep inner mm true.

**Phase 4 — Polish (F-U5, F-U7, F-U10–F-U13).**
Bulk profile picker in list toolbars; 44 px touch targets / action menu on mobile profile rows; aria-labels + live region; busy state on profile switch. Each independent.

---

## L. Recommended Target Experience

1. **Settings editor.** One workspace per company at *Printing & Documents*: type cards across the top; selecting a type shows its profiles; **New/Edit opens a two-pane editor** — left: identity, paper, layout, visibility grouped as today; right: **sticky live preview** rendering through the same fetch pipeline. Dirty state badges the Save button and guards navigation.
2. **Side-by-side live preview.** Every change (toggle, text field, paper size, logo width) repaints the preview within ~350 ms without scrolling; preview can be expanded full-width; Sample/Latest-real switch always states what is shown, with an honest empty state.
3. **Mobile preview interaction.** Below `lg`, editor and preview become a segmented switch (Edit | Preview) retaining the draft; the preview renders at true mm size with pinch/zoom-scale buttons; touch targets ≥44 px.
4. **Actual document print experience.** Every document type has a print page: server-resolved context, true-size paper, Print (browser dialog), Download, Share, Close. POS receipts get the same page as invoices — compact, receipt-shaped, with profile selection.
5. **Consistent document actions.** `DocumentActions` remains the single toolbar: Print opens the dialog; the Share menu is the only place Share/Download live; endpoints reached from Print use inline streaming, never attachment.
6. **Profile selection.** Default profile is used silently and **named** on every document page; with multiple profiles a selector appears (all breakpoints); the workspace marks the default and explains the fallback when none exists.
7. **PDF download and sharing.** Download is always an explicit, correctly labelled action; Share uses the capability ladder (native sheet → WhatsApp → download fallback) unchanged.

---

## Verification statement

Code-path-traced and PDF-byte-verified: endpoint dispositions, profile resolution, preview data flow, matrix entries, isolation. December 4 remediation outputs (12 generated PDFs incl. embedded logos and alias widths) were regenerated this session and remain valid. **Not performed (unverified):** interactive browser runs at the five viewport sizes, print-dialog behaviour per browser, screen-reader announcements, and popup-blocker interaction — these require a human or browser automation session and are flagged as such wherever cited above.
