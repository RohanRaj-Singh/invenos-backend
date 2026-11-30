# Invenos — Mobile Current-State Audit

**Status:** Read-only audit. No application code, schema, or dependency changed.
**Branch:** `variation/clothing-erp` (dirty working tree preserved untouched)
**Date:** 2026-11-30
**Method:** Direct file reads of every screen listed below plus shell/CSS/dependency inspection. Claims marked **[verified]** come from reading the cited file:line. Claims marked **[assumed]** need physical-device confirmation.

> Tooling note: the `grep` tool is unreliable in this workspace (returns no matches for strings that demonstrably exist). All findings were gathered with direct file reads and PowerShell `Select-String`.

---

## 1. Executive summary

Invenos is a **desktop-first ERP with per-screen mobile patches**, not a mobile-first application.

The important distinction:

| Layer | State |
| --- | --- |
| **Screen layouts** | Surprisingly good. POS, products, sales, contacts, returns and production already have dedicated `<640px`/`<768px` card branches. |
| **Application shell** | Genuinely broken on mobile. `100vh`, no dynamic viewport, no safe-area handling, and a class (`safe-area-bottom`) that does not exist. |
| **Design system** | No touch-size tier at all. Every button is ≤ 36px, checkboxes 16px. |
| **Dialogs** | The single largest defect. No max-height, no scroll, vertically centred — tall dialogs lose their buttons off both edges of the screen. |
| **PWA / native** | Nothing exists. No manifest, no service worker, no icons, no Capacitor. |

So the work is **not** "build mobile screens". It is: **fix the shell, add a touch tier to the design system, make dialogs sheet-capable, and close a short list of specific gaps.** Most screens then come along for free.

### Highest-severity findings (verified)

| # | Finding | Evidence | Impact |
| --- | --- | --- | --- |
| 1 | `DialogContent` has no `max-h`/`overflow-y-auto` and is centred with `-translate-y-1/2` | `components/ui/dialog.tsx:56` | Tall dialogs (`AdjustStockDialog` ~550px, `ConfirmTransactionDialog`, `SaleDetail` delete + textarea, low-stock warning) put **both** the top and the action buttons off-screen with no way to scroll. Blocks stock adjustment, sale confirmation, and returns on a phone. |
| 2 | Shell is `h-screen overflow-hidden` | `layouts/AppLayout.tsx:34` | `100vh` includes mobile browser chrome → inner scroll regions are taller than the visible area; content sits under the URL bar/toolbars and the page cannot self-correct. |
| 3 | `safe-area-bottom` is an **undefined class** | used `layouts/BottomNav.tsx:69`; not defined in `resources/css/app.css` (140 lines) or `tailwind.config.js` | Bottom nav sits under the iPhone home indicator / Android gesture bar. |
| 4 | No `viewport-fit=cover` | `resources/views/app.blade.php:5` | `env(safe-area-inset-*)` resolves to 0 even if used. Safe areas must be enabled at the viewport first. |
| 5 | POS mobile cart uses a hard pixel height | `Pages/pos/SaleBill.tsx:1194` `style={{height:'calc(100vh - 250px)'}}` | Focused quantity input + "Proceed to Payment" hide behind the virtual keyboard; parent is `overflow-hidden` so the page cannot scroll them back. |
| 6 | Transfer "Confirm stock" commits on one tap, no dialog, no processing guard | `Pages/warehouse/Transfers/Show.tsx:97-104` | Moves real inventory at two companies. Double-tap on a slow connection double-confirms. |
| 7 | `ContactsList` renders **no pagination controls** at all | `Pages/contacts/ContactsList.tsx` (195 lines, `meta` destructured but no pager) | With server-side pagination, page 2+ is unreachable on **desktop too**. Functional bug, not mobile-only. |
| 8 | Return item checkbox 16px, expand chevron 24px | `Pages/returns/ReturnPage.tsx:392, :413` | Both are structurally required to complete a return; present once per item. |
| 9 | Every `Button` size ≤ 36px; no 44px tier | `components/ui/button.tsx` (`default h-8`, `sm h-7`, `xs h-6`, `lg h-9`) | Below the 44×44 WCAG/Apple/Android minimum across the whole app. |
| 10 | `ReportTable` has `overflow-x-auto` but **no `min-w`** | `Pages/reports/components/ReportTable.tsx:91-93` | Tailwind tables auto-layout → a 7-column report *compresses* to ~45px cells instead of scrolling. Illegible, not broken. |

Everything above is a **small, targeted fix** — none of it requires a new application.

---

## 2. What already works (do not rebuild)

Reusable foundations confirmed by reading the files:

| Foundation | Path | Note |
| --- | --- | --- |
| Capability-aware navigation registry + single visibility predicate | `features/navigation/registry.ts` (`isNavigationItemVisible`) | Already supports `businessTypes`, `capability`, `labelByBusinessType`. Business-type-aware nav **already exists** — extend it, don't replace it. |
| Mobile bottom nav with "More" sheet | `layouts/BottomNav.tsx` | Real mobile-nav implementation, bottom `Sheet`, hides itself on `/sales/pos`. |
| Bottom-sheet primitive | `components/ui/sheet.tsx` (`SheetContent side="bottom"`) | Already shipped. **Vaul is not needed.** |
| Mobile cart + payment drawer | `features/billing/MobileCartList.tsx`, `MobilePaymentDrawer.tsx` | Existing mobile POS surfaces. |
| Card-based mobile lists | `ProductCardView.tsx`, `SalesList` mobile branch, `ContactsList` mobile branch, `ReturnPage` mobile branch, `Production/Index` mobile branch | The house pattern is already established and consistent. |
| Permission + capability hooks | `useAuth().can/canModule/hasCapability`, `usePermission` | Single source for nav and action gating. |
| Company/org context | `useCompanyContext()` | Passthrough of shared props; no new context needed. |
| Dashboard section primitives | `features/dashboard/{MetricStrip,Section,DataTable,ActionRequired}` | Newly built; `DataTable` already has `hideOnMobile`. |
| Web Share + PDF sharing | `lib/share-invoice.ts`, `lib/whatsapp.ts` | Already handles `navigator.share`, secure-context and desktop fallback. |
| Print documents | `print.css`, `PRINT_PAGES` in `app.tsx:17-25` | Print pages render **without** the app shell — correct for PDF viewing. |

---

## 3. Shell findings (affects every screen)

### 3.1 Viewport and height

```
resources/views/app.blade.php:5
<meta name="viewport" content="width=device-width, initial-scale=1">
```
Missing `viewport-fit=cover`. **[verified]**

```
layouts/AppLayout.tsx:34   <div className="app-shell flex h-screen overflow-hidden bg-background">
layouts/AppLayout.tsx:68   <main className="app-main flex-1 overflow-y-auto">
layouts/Sidebar.tsx:107    'h-screen border-r ...'
Pages/components/SettingsComponents.tsx:40   style={{height:'calc(100vh - 57px)'}}
Pages/pos/SaleBill.tsx:1194   style={{height:'calc(100vh - 250px)', overflowY:'auto'}}
Pages/purchases/PurchaseBill.tsx:721  …same calc…
Pages/returns/ReturnPage.tsx:217      <div className="h-full flex flex-col overflow-hidden">
```
`h-screen` = `100vh`, which on iOS Safari and Chrome Android includes the collapsing URL bar. `dvh`/`svh` are used in exactly one place (`RecordPaymentDialog.tsx:98` `max-h-[75dvh]`). **[verified]**

### 3.2 Safe areas

`safe-area-bottom` is applied at `BottomNav.tsx:69` but is **defined nowhere**. `app.css` (140 lines) contains scrollbar and theme rules only; `tailwind.config.js` has no safe-area plugin. So on notched devices the bottom nav overlaps the home indicator. **[verified]**

### 3.3 Fixed bottom nav interaction with content

`BottomNav` renders a `fixed bottom-0` nav plus an `md:hidden h-16` spacer sibling (`BottomNav.tsx:112`). Pages are expected to add their own `pb-*`: `SaleDetail.tsx:110` (`pb-24`), `PaymentsList.tsx:119` (`pb-28`), `ContactDetail.tsx:60` (`pb-20`). `ReturnPage` adds none and relies on the spacer — a fragile contract. **[verified]**

### 3.4 Header

`Header.tsx` is a single `sticky top-0 h-14` bar. On mobile it shows: menu button, logo, `CompanySwitcher compact`, quick-actions `+` dropdown, notifications, dark-mode toggle, user menu. That is **6 controls in 56px**, most as `size="icon"` (32px). It fits but is dense; there is no mobile-specific header. **[verified]**

### 3.5 Virtual keyboard

No `visualViewport` listener, no `interactive-widget` meta, no `scroll-margin`/`scroll-padding` anywhere. Bottom-anchored submits (`MobilePaymentDrawer.tsx:130-136`, `SaleDetail` delete dialog) sit under the keyboard when an input inside them is focused. **[verified by code; activation behaviour assumed]**

---

## 4. Design-system findings

| Token | Value | Line |
| --- | --- | --- |
| `Button default` | `h-8` (32px) | `button.tsx` |
| `Button sm` | `h-7` (28px) | ″ |
| `Button xs` | `h-6` (24px) | ″ |
| `Button lg` | `h-9` (36px) | ″ |
| `Button icon` | `size-8` (32px) | ″ |
| `Badge` | `h-5` (20px) | `badge.tsx:8` |
| `Checkbox` | `size-4` (16px) | `checkbox.tsx:11` |

**No size in the system reaches 44px.** `sm` (28px) is the most-used size for destructive/transactional actions (product actions, report toolbar, return submit). **[verified]**

`DialogContent` (`dialog.tsx:56`): `fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2`, `max-w-[calc(100%-2rem)]`, **no `max-h`, no `overflow-y-auto`**. `DialogFooter` exists and is correct (`flex-col-reverse … sm:flex-row`) but is rarely used by the app's dialogs. **[verified]**

`SheetContent side="bottom"` already provides `inset-x-0 bottom-0 h-auto border-t` plus translate animations — a working bottom sheet. **[verified]**

---

## 5. Per-screen current state

Breakpoints in use are **inconsistent**: POS uses `sm` (640px), lists use `md` (768px).

| Screen | Mobile strategy | Worst verified issue |
| --- | --- | --- |
| Login / Forgot / Reset / Confirm | reflow (`min-h-screen … p-4`) | none structural; needs `dvh` + `autocomplete`/`inputMode` on email/password |
| Workspace / company select | reflow (`WorkspaceLayout.tsx:42` `min-h-screen flex-col`) | not audited in depth — verify in M1 |
| Dashboard (`/`) | reflow; `DataTable` with `hideOnMobile` + `min-w-[420px]` | `DateRangeControl` presets ~22px tall |
| Warehouse dashboard | reflow; same `DataTable` | low-stock table lacks `hideOnMobile`; 22px presets |
| POS (`/sales/pos`) | **dedicated mobile branch** (`sm:hidden`), `MobileCartList` + `MobilePaymentDrawer` | `calc(100vh - 250px)` keyboard trap; **no discount/Hold/Clear/confirm step on mobile**; steppers ignore unit increment; held sale cannot be resumed |
| Products list | **dedicated card view** (`md:hidden`) — best-implemented screen | pagination row cannot fit 360px (no wrap/scroll) |
| Product details | reflow | six 28px action buttons; `AdjustStockDialog` unscrollable |
| Sales list | **dedicated card view** (`md:hidden`) | row-open chevron 16px; search round-trips the server per keystroke |
| Sale detail | reflow | action strip overflows with hidden scrollbar → Delete can be off-screen; delete dialog unusable with keyboard |
| Sale print / PDF | no shell (`PRINT_PAGES`), `print.css` | invoice item table `min-w-[560px]` → horizontal scroll on every phone |
| Purchases (list/bill/detail) | list has mobile cards; bill mirrors POS | same `calc(100vh - 250px)` at `PurchaseBill.tsx:721` |
| Inventory adjust | form reflow, inputs `h-10` | fine; dialog is the blocker |
| Warehouse adjustments | reflow; table `min-w-[640px]` | 7-col table, ~280px horizontal scroll |
| Warehouse reports | reflow; table `min-w-[720px]` | 36px date inputs |
| Warehouse production | **dedicated card view** (`md:hidden`) | none major |
| Transfers list | card list (mobile-native) | none major |
| Transfers show (receive) | reflow | **one-tap irreversible confirm**; `window.prompt` for reversal reason |
| Transfers create (dispatch) | reflow | line rows collapse to 5 stacked fields each; fixed `w-44` search |
| Contacts list | **dedicated card view** (`md:hidden`) | **no pagination UI at all** (also affects desktop) |
| Contact detail | reflow | 2-col info grid truncates long emails; no `tel:`/`mailto:` |
| Reports landing | reflow | cleanest screen in the app |
| Report tables (15+) | reflow | `ReportTable` missing `min-w` → columns compress instead of scroll |
| Returns | **dedicated card view** (`md:hidden`) | 16px checkbox + 24px chevron; `h-full overflow-hidden` shell |
| Settings | reflow | `SettingsComponents.tsx:40` hard `calc(100vh - 57px)` |
| Notifications | `NotificationMenu` popover | not audited in depth |

---

## 6. Workflows that are impaired on mobile (not merely ugly)

1. **POS checkout** — cart discount, hold/resume, clear-cart and the review step exist only in the desktop subtree (`SaleBill.tsx:1178-1188`, `:1253-1268`). A phone cashier cannot discount a whole cart or hold a sale, despite the toast claiming held sales are resumable (nothing reads `invenos-pos-held`).
2. **Stock adjustment** — the dialog is taller than a phone viewport and cannot scroll; Save is unreachable with the keyboard open.
3. **Sale confirmation / returns confirmation** — `ConfirmTransactionDialog` embeds an item table with no scroll; with >6 lines the confirm button is off-screen.
4. **Transfer receiving** — works in 3 taps, but one of them is an unguarded irreversible inventory commit.
5. **Returns** — 8–10 taps with two sub-44px required controls per item.
6. **Reading any report** — 7-column tables compress to unreadable cells.
7. **Browsing contacts beyond page 1** — impossible on any device.

---

## 7. What this audit deliberately did not cover

- Physical-device behaviour (iOS Safari keyboard, safe areas, standalone mode). All such statements are **[assumed]**.
- Settings, Platform console and Notifications depth.
- Performance of list queries at scale.
- Offline behaviour (none exists to test).
