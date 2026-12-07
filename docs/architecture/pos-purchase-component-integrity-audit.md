# POS & Purchase Bill — Component Integrity and UX Audit

**Status:** read-only audit. No application source, backend, schema, or config was changed.
**Branch:** `variation/clothing-erp` · **HEAD:** `2eddb1c42624efa65ca667e60a1f7f80b4e4141e` (unchanged)
**Scope:** React/TypeScript component structure, props, state ownership, event handlers, and shared-vs-duplicated logic.

---

## 1. Component map

| Responsibility | Component | Notes |
|---|---|---|
| Page shell, cart + payment state | `Pages/pos/SaleBill.tsx` (1568 lines) | Owns `cart`, `amountPaid`, `paymentMethod`, `discount`, `discountInput`, `showConfirm`, `showMobilePayment` |
| Page shell, cart + payment state | `Pages/purchases/PurchaseBill.tsx` (1200 lines) | Same shape, but **different** discount model (see §3) |
| Product search + create | `features/transactions/search/SearchBar.tsx` | `forwardRef`, exposes `focus()` |
| Inline customer creation | `features/pos/components/CustomerSelect.tsx` | POS-only |
| Supplier picker | `Pages/purchases/PurchaseBill.tsx` → `SupplierCombobox` (inline, L52) | Not extracted |
| Inline product creation | `features/products/QuickProductSheet.tsx` | Shared by both pages |
| Unit selection | `features/products/UnitSelector.tsx` | Shared by both |
| Mobile cart | `features/billing/MobileCartList.tsx` | Shared by both |
| Mobile checkout bar | `features/mobile/MobileStickyActions.tsx` | Shared by both |
| Mobile cart actions | `features/billing/MobileCartActions.tsx` | Shared by both |
| Mobile payment | `features/billing/MobilePaymentDrawer.tsx` | Shared by both |
| Desktop payment bar | `features/transactions/payment/PaymentPanel.tsx` | Shared by both |
| Payment numbers (mobile only) | `features/transactions/payment/PaymentSummary.tsx` | **Used in exactly one place** |
| Confirm dialog | `features/transactions/dialogs/ConfirmDialog.tsx` | Shared by both |
| Desktop cart totals | `features/transactions/cart/CartSummary.tsx` | **POS only** — Purchase Bill has its own inline copy |
| Keyboard layer | `features/transactions/keyboard/useKeyboardShortcuts.ts` | Shared by both |

**Shared/duplicated split.** 11 components are genuinely shared. The duplication that remains is in *page-level* code: the discount summary, the confirm-dialog wiring, the cart row rendering, and the total/subtotal block are each written twice — once in POS, once in Purchase Bill — and have drifted.

---

## 2. Confirmed defects

### P1-1 — `discountInput` means two different things in the same page

**Confirmed, source-level.** One state variable, two meanings.

`SaleBill.tsx:327` — `const [discountInput, setDiscountInput] = useState('')`

- **Desktop** (`CartSummary.tsx:39,58`): the *Rs.* input binds `value={discount || ''}` and the *%* input binds `value={discountInput}`. `discountInput` = **percentage string**.
- **Mobile** (`SaleBill.tsx:1359`): `value={discountInput || (discount > 0 ? String(discount) : '')}` — one field that shows `discountInput` first, falling back to the rupee amount. The sheet's label is `Discount` with prefix `Rs.` (`SaleBill.tsx:1356,1364`), and its handler writes the typed value into `discountInput` (`SaleBill.tsx:1361`) and into `discount` (`SaleBill.tsx:1362`).

So on mobile `discountInput` is **rupees**, on desktop it is **percent** — in the same component, holding the same state.

Consequence, confirmed by tracing the desktop handlers:
- Open POS desktop, type `10` in the % box → `discountInput = '10'`, `discount = 10%` of subtotal.
- Switch to mobile (or open the mobile sheet) → the field shows `discountInput` = **`10`**, with an `Rs.` prefix. It reads as Rs. 10 when it is actually 10%.

### P1-2 — `discountInput` is persisted to sessionStorage with the wrong meaning

**Confirmed.** `PurchaseBill.tsx:364` and `SaleBill.tsx:379` restore `discountInput` verbatim. Because the meaning differs per surface, a restored value renders as the wrong unit.

### P1-3 — Mobile has no percentage-discount entry of its own

**Confirmed.** The known issue is real, and the cause is narrower than "mobile is missing a feature".

- Desktop POS: `CartSummary.tsx:35-65` — two inputs, Rs. and %, both always visible, side by side.
- Desktop Purchase: `PurchaseBill.tsx:903-925` — a **flat/pct toggle** (`discountMode`), one input.
- Mobile (both pages): a single Rs. field plus four preset buttons `None / 5% / 10% / 20%` (`SaleBill.tsx:1368-1383`, `PurchaseBill.tsx:1031-1045`).

The mobile preset buttons *do* compute a percentage (`subtotal * pct / 100`). So percentage discount **is** reachable on mobile — but only through four fixed values. An arbitrary percentage (say 7% or 12.5%) cannot be entered on mobile, while it can on desktop in both pages.

**Smallest correct fix:** the mobile sheet needs a % input mirroring the desktop one, and `discountInput` must stop being overloaded (see P1-1). The percentage → amount conversion already exists in `cart-domain.ts:17` (`computeCartDiscount`) and is already used by the desktop POS path — it does not need to be reinvented.

### P1-4 — Customer advance / retained credit does not exist in the backend

**Confirmed by exhaustive search of `app/`:**

```
$ grep -ri 'advance' app/     →  app/Domains/Ledger/PartyLedgerService.php:197
```

**One** hit — a read filter. There is **no writer**, no controller, no route, no service, no model, no table, and no permission for a customer advance anywhere in the Laravel backend.

The schema *permits* the type (`financial_transactions.type` enum includes `advance`), and the frontend has display labels for it (`features/ledger/presentation.ts:17`, `Pages/contacts/components/LedgerView.tsx:10`, `types/index.ts:358`), so it looks like a feature that was designed and never built. `CashLedgerService::CASH_TYPES` (`:21`) excludes `advance`, meaning even if a row were written it would be **excluded from cash reports** while `PartyLedgerService` would read it as a settlement.

What actually happens to excess today (`SaleService.php:358-359, 441, 467`):
- `amount_applied = min(tendered, total)` — correct.
- `change_amount = tendered - total` — persisted on the sale row.
- The cash ledger records **only** `amount_applied` (`:454`). The excess never reaches the ledger.
- `PartyBalance`: `+grand_total` then `−amount_applied` → net **zero**. The excess is invisible to `contacts.current_balance`.

**So Option B (retain as advance) is not supported — and it is not a frontend problem.** A UI toggle alone would produce a sale whose money is neither returned nor recorded. This requires backend work: a ledger type that is cash-received but not a settlement, a party-balance operation that moves the balance *negative* (customer holds credit), a draw-down path when a later sale consumes the credit, and reversal handling so deleting the sale returns the advance. The `advance` enum value and the existing `PartyLedgerService` filter are a usable starting point, but `CASH_TYPES` semantics need splitting into "cash movements" vs "cash settlements".

**Answer to the question asked:** Option A (return change) is fully supported and correctly recorded. Option B is **unsupported** and requires backend work before any UI can offer it. The one thing that *is* missing from Option A is that the **excess is not recorded as cash out** — see P1-5.

### P1-5 — The returned change is never recorded as cash leaving the till

**Confirmed.** `SaleService.php:448-469` writes one ledger row of `amount_applied`. Nothing records that Rs. 2,000 went back out of the drawer. `change_amount` lives only on the sale row.

Consequence: the cash ledger's "total in" is **less** than the money physically received, by exactly the change given out. The cash-flow report, day-book cash summary and balance sheet all understate cash for any day with an overpayment, and the difference is silently absorbed into owner capital. The receipt also cannot show a "cash out" line because there is none.

### P2-1 — `PaymentSummary` is used in exactly one place

**Confirmed.** `PaymentSummary.tsx` is imported and rendered only by `MobilePaymentDrawer.tsx:7,133`.

The desktop bar (`PaymentPanel.tsx:99-113`) shows change **or** outstanding as inline text, and adds an "Applied" chip only when `received > 0`. The confirm dialog (`ConfirmDialog.tsx:110-125`) shows Payment, then Applied *only if* `received !== applied`, then Outstanding, then Change Due.

So the same financial state is presented three different ways:
- **Drawer**: a bordered 5-row block, always all five rows.
- **Desktop bar**: two inline spans, one of which is conditional.
- **Confirm dialog**: four rows, "Applied" conditional, "Outstanding" shown even at 0.

The M3.1 work introduced `PaymentSummary` to make the drawer consistent, but did not extend it to the other two surfaces. **The desktop POS never shows "Amount Received" at all** — it shows a raw input. A cashier reading the desktop bar sees `Change: Rs. 2,000` with no indication that Rs. 10,000 came in.

### P2-2 — The receipt shows change; the printed invoice does not

**Confirmed.**
- `ReceiptDialog.tsx:111-128` — Amount Applied, Change (when > 0), Outstanding (when > 0).
- `features/printing/components/InvoiceTotals.tsx:42-51` — Paid, Outstanding. **No Change row.**
- `resources/views/documents/partials/sale-invoice-body.blade.php:73-75` — Paid, Outstanding. **No Change row.**

A customer who pays Rs. 10,000 on an Rs. 8,000 bill sees "Change Rs. 2,000" on screen and a printed invoice showing only "Paid 8,000".

### P2-3 — `PaymentPanel` shows the change but not the amount applied

**Confirmed, and it is a financial-communication defect.** `PaymentPanel.tsx:99-113` renders `Change` and `outstanding` but **not** `applied`. The user typed 10,000; the bar says "Change: Rs. 2,000" and the bill total is 8,000 — the applied amount is inferable but never stated. `getPaymentDisplayState` (`payment-domain.ts:22-30`) returns exactly one of change/outstanding, so on a desktop overpayment the bar shows change but no balance, and the "Applied" chip is the only applied figure.

### P2-4 — Desktop and mobile use three different discount controls for the same field

| Surface | Control | File |
|---|---|---|
| POS desktop | Two inputs, Rs. and %, always visible | `CartSummary.tsx:35-65` |
| Purchase desktop | Rs./% toggle, one input | `PurchaseBill.tsx:903-925` |
| Mobile (both) | One Rs. field + 4 preset % buttons | `SaleBill.tsx:1356-1383` |

Three different UIs for one value. `PurchaseBill` even has a `discountMode` state (`:233`) that POS does not.

### P2-5 — The mobile drawer's content overflows above the viewport when the keyboard opens

**Confirmed.** `MobilePaymentDrawer.tsx:85-88` applies `max-h-[85vh] max-h-[85dvh] overflow-y-auto` together with `style={{ marginBottom: 'var(--kb-inset)' }}`.

`max-h` caps the height, but `margin-bottom` *shifts the box up* without reducing its height. With `--kb-inset: 320px` on a 390×844 screen, the drawer occupies 651px of height pushed to end at y=524 — its **top is at −127**, i.e. 127px above the viewport. The scroll container cannot scroll to content that is above its own origin, so the header ("Payment"), the "Amount Due" total and the top of the payment-method grid are **unreachable**. The drawer also cannot scroll (`scrollHeight === clientHeight`, `canScroll: false`), because the overflow is above the box, not inside it.

The `--kb-inset` itself is correct and published (`AppLayout.tsx:53`); the defect is that it is applied as a margin on a `fixed bottom-0` box instead of reducing the available height.

### P2-6 — The confirm button overlaps the checkout bar

**Confirmed.** The drawer is `z-50`; `MobileStickyActions` is `z-30`. But both are `fixed` at `bottom-0`, so the drawer covers the bar rather than the reverse — and the drawer's own Confirm button (at y 864-912 on a 430×932 screen) sits **inside** the region the sticky bar occupies (863-932). Overlap: 390×48px.

The bar is `sm:hidden` now, and the drawer only exists on mobile, so both are visible together on a phone by design. The drawer is meant to cover the bar — but the drawer's Confirm button and the bar's "Proceed to Payment" button are then both present in the same place, and the bar's own spacer reserves height the drawer does not account for.

### P2-7 — Two different "no payment" permissions between desktop and mobile

**Confirmed.**
- Mobile `MobilePaymentDrawer.tsx:171` — `disabled={isZero && !canCredit}`.
- Desktop `PaymentPanel.tsx:116` — the `None` button has **no** `disabled` and no permission prop.

A role without `sales.credit` can press "None" on desktop and is rejected by the server *after* filling in the whole bill (`SaleService.php:374-380`). M3.1 added `canCredit` to `PaymentPanel` but the wiring in `SaleBill.tsx:1409` passes it — and `PaymentPanel.tsx` still ignores it on the quick-pay row.

### P2-8 — The drawer mixes two presentations of "amount due"

`MobilePaymentDrawer.tsx:103-106` shows a large centred "Amount Due" total. `PaymentSummary.tsx:29` then shows the same number again as "Sale Total". Two identical figures, one large and one in a table, on the same screen.

### P3-1 — Shortcut discoverability: a ⌘K hint points at a command palette that does not exist

**Confirmed.** `layouts/Header.tsx:58` renders a `<kbd>⌘K</kbd>` badge. A search of `resources/js` for `CommandPalette`, `command-palette` or `metaKey === 'k'` returns **nothing**. The badge is decoration for a feature that was never built.

Meanwhile the shortcuts that *do* exist are undiscoverable:
- `useKeyboardShortcuts.ts:62-68` — F2 search, F3 party, F4 quantity, F9 payment. **No `kbd` hint anywhere** for F2/F3/F4/F9.
- `PaymentPanel.tsx:135-137` — `⌘⏎` on the record button, `hidden sm:inline-flex` (desktop only).
- `SearchBar.tsx:166-168` — `⏎` on the highlighted result, `hidden sm:inline-flex`.

There is **no** shortcut reference dialog, help button, or command palette. A new cashier has no way to learn F2/F3/F4/F9 except by reading source.

Also note `data/settings.ts:31` defines `keyboardShortcutsEnabled: true`, but that flag is **never read** — it is mock data, not a live setting.

### P3-2 — F4 focuses a ref that is only attached while editing

`SaleBill.tsx:414` — `onFocusQuantity: () => editInputRef.current?.focus()`. `editInputRef` is attached at `:1136` and `:1173`, both **inside the inline price/discount editor**, which only exists when `editingPrice`/`editingDisc` is set. So F4 is a no-op in the normal state. `PurchaseBill` does not wire F4 at all.

### P3-3 — Desktop touch targets

`PaymentPanel.tsx:95` — the amount input is `h-8` (32px). The method buttons and quick-pay buttons are `h-8`/`px-2.5 py-1` (roughly 28-30px). `MobileNumberInput` is `h-11` (44px) and `MobileStickyActions` buttons are `h-9`/`size="touch"`. A 32px target is below the 44px guideline. This is mitigated by the `sm:` breakpoint (desktop has a mouse), but the desktop panel is also reachable on a tablet in landscape at 768px, where `sm:` applies.

---

## 3. Known issues — verdicts

| Known issue | Verdict |
|---|---|
| Mobile payment button overlaps the price area | **Confirmed, two distinct causes.** (a) P2-6: the drawer's Confirm button and the sticky bar occupy the same region (z-50 over z-30, 390×48px measured overlap). (b) P2-5: with the keyboard open the drawer's top content is pushed above the viewport and is unreachable — a different defect that produces the same "I can't see the amount" symptom. |
| No choice between returning change and retaining excess as credit | **Confirmed — and Option B is not supported by the backend.** P1-4. `change_amount` is not an advance: the excess never reaches the ledger, never moves `contacts.current_balance`, and no draw-down path exists. A UI-only toggle would record the money nowhere. |
| Payment information not arranged clearly enough | **Confirmed, with a specific cause.** P2-1: `PaymentSummary` — the component built to fix this — is used in exactly one of the three payment surfaces. Desktop shows no "Amount Received" at all (P2-3). |
| Mobile missing flat Rs discount | **Partially confirmed.** Mobile *has* a flat Rs field (`SaleBill.tsx:1356-1365`). What mobile lacks is **arbitrary percentage** entry (only 4 presets) — and the deeper defect is P1-1, where `discountInput` means "percent" on desktop and "rupees" on mobile. |

---

## 4. Component integrity problems

**State ownership is duplicated, not shared.** `amountPaid`, `paymentMethod`, `showConfirm`, `showMobilePayment` are declared independently in both pages (`SaleBill.tsx:330-337`, `PurchaseBill.tsx:215-218`) with near-identical logic. The pages are ~1500 and ~1200 lines each and each reimplements the cart row, the totals block, the confirm-dialog wiring and the quick-fill handler (`handleQuickPay` is written twice, `SaleBill.tsx:737`, `PurchaseBill.tsx:373`).

**The two pages have drifted on discount semantics** (P1-1, P2-4) — a direct consequence of that duplication.

**`PaymentSummary` takes `formatCurrency` as a prop** (`PaymentSummary.tsx:6`) although `formatCurrency` is a plain importable helper (`@/lib/format`). Every consumer must thread it in. A presentation component should not need the formatter passed to it.

**`PaymentSummary` recomputes nothing** — good, it takes `applied`/`change`/`outstanding` as props. But it is the *only* surface that does, which is why the other two drifted (P2-1).

**`ConfirmTransactionDialog` takes `subtotal`/`discount` as optional props** (`ConfirmDialog.tsx:19-20`) and conditionally renders them (`{subtotal !== undefined && discount > 0 && ...}`). POS passes them; Purchase passes them; but the component's own `grandTotal` is always required, so the subtotal row can silently disappear — a layout that shifts when a value is absent rather than a stable block.

---

## 5. Discoverability

A cashier using Invenos for the first time currently has **no way** to learn:
- that F2 focuses search, F3 opens the customer picker, F4 edits quantity, F9 opens payment;
- that `⌘⏎` completes a sale (the only hint is on the desktop record button, `hidden sm:inline-flex`);
- that `⏎` adds the highlighted search result (hint is `hidden sm:inline-flex`).

The one visible hint in the global chrome — `⌘K` in the header — points at a command palette that does not exist, so it teaches nothing and implies a missing feature.

**Recommendation — one compact reference, contextual hints on the controls that matter.** Three layers, no new chrome:

1. **A shortcut reference dialog** opened by a small `?` or `⌘/` affordance, and reachable from the POS and Purchase Bill headers. A single static table (key → action) is enough; it does not need to be dynamic. `features/transactions/keyboard/` is the natural home, and it is the same place the shortcut map already lives in code.
2. **Inline `kbd` hints on the two controls that already own a shortcut** — the search field (`F2`) and the checkout button (`⌘⏎`). The `PaymentPanel` already does the latter; extend the pattern rather than inventing a new one. Keep them `hidden sm:inline-flex` so mobile is not cluttered.
3. **Remove or implement the `⌘K` badge.** A hint that points at nothing is worse than no hint.

Avoid per-control labels everywhere — that is the clutter the brief warns about. Three layers, with the reference dialog as the fallback.

---

## 6. Recommended fixes

| # | Fix | Component / file | Why | Affects |
|---|---|---|---|---|
| 1 | Stop overloading `discountInput`: give the mobile sheet its own percent input and its own state; keep `discountInput` meaning "percent" everywhere | `SaleBill.tsx:327,1356-1383`; `PurchaseBill.tsx:230,1019-1029`; `CartSummary.tsx:39,58` | P1-1, P1-2, P2-4 — one value, one meaning | Both |
| 2 | Add arbitrary % entry to the mobile discount sheet, reusing `computeCartDiscount` | `SaleBill.tsx:1356-1383`; `PurchaseBill.tsx:1019-1029` | Mobile parity with desktop | Mobile |
| 3 | Use `PaymentSummary` in the desktop `PaymentPanel` and the confirm dialog instead of bespoke rows | `PaymentPanel.tsx:99-113`; `ConfirmDialog.tsx:110-125` | P2-1, P2-3 — one presentation of the same state | Both |
| 4 | Fix the drawer height: replace `marginBottom: var(--kb-inset)` with a height reduction (`max-h-[calc(85dvh-var(--kb-inset))]`) so content stays inside the viewport | `MobilePaymentDrawer.tsx:85-88` | P2-5 — 127px of the drawer was above the viewport with the keyboard open | Mobile |
| 5 | Resolve the confirm-button / checkout-bar overlap: either hide the sticky bar while the drawer is open, or inset the drawer above it | `MobilePaymentDrawer.tsx:80-88`; `MobileStickyActions.tsx:60` | P2-6 — 390×48px overlap | Mobile |
| 6 | Wire `canCredit` to the desktop quick-pay "None" button | `PaymentPanel.tsx:116`; `SaleBill.tsx:1409` | P2-7 — server rejection after the fact | Desktop |
| 7 | Add a "Change" row to the printed invoice | `InvoiceTotals.tsx:42-51`; `sale-invoice-body.blade.php:73-75` | P2-2 — screen and print disagree | Print/PDF |
| 8 | Record the change as cash out, or state in the receipt that it was returned outside the system | `SaleService.php:448-469` | P1-5 — cash-on-hand does not reconcile | Backend |
| 9 | **Design the advance/credit feature before any UI** — ledger type, balance direction, draw-down, reversal, permission | new domain work | P1-4 — Option B cannot be a frontend toggle | Backend + UI |
| 10 | Add a shortcut reference dialog; add `F2`/`⌘⏎` hints to the search field and checkout button; remove the `⌘K` badge | `features/transactions/keyboard/`; `SearchBar.tsx`; `layouts/Header.tsx:58` | P3-1 — shortcuts exist but are invisible | Both |
| 11 | Make F4 focus a real target, or drop it from the map | `SaleBill.tsx:414`; `PurchaseBill.tsx:567` | P3-2 — currently a no-op | Both |
| 12 | Remove the duplicated "Amount Due" total from the drawer, or the "Sale Total" row from the summary | `MobilePaymentDrawer.tsx:103-106`; `PaymentSummary.tsx:29` | P2-8 — the same number twice | Mobile |
| 13 | Raise desktop payment touch targets to `h-9`/`h-10` | `PaymentPanel.tsx:95,116,126,133` | P3-3 — 32px is below the 44px guideline | Desktop/tablet |
| 14 | Extract a shared discount control and a shared totals block | new `features/transactions/` component | P2-4 — stops the two pages drifting again | Both |

**Sequencing.** 1→2→3 are the cheapest and remove the most confusion; 4→5 are the layout fixes; 6→8 are small and financial; 9 is its own milestone and should not be mixed with UI work; 10→11→12→13 are polish.

---

## 7. UX observations (not defects)

- The mobile flow is genuinely good where it exists: the drawer's method grid, quick-fill (`Exact`/`Half`/`No Payment`), the inline blocked-reason message instead of a dead button, and the `canCredit` gate on "No Payment" are all better than the desktop equivalents.
- `MobileCartActions` (`features/billing/MobileCartActions.tsx`) is a good pattern — a horizontally scrollable strip that keeps the bar one line tall on a 360px screen. The discount/hold/clear trio matches the desktop summary.
- The `TransactionSummary` component (POS) is well structured; the problem is that Purchase Bill has a near-copy inline instead of using it.
- The drawer's "Amount Due" hero number is the right instinct — the problem is that it is repeated in the summary block rather than replacing it.

---

## 8. Verification notes

**Confirmed by source reading** — every file:line above was read in full, not inferred from search hits:
`SaleBill.tsx`, `PurchaseBill.tsx`, `MobilePaymentDrawer.tsx`, `PaymentPanel.tsx`, `PaymentSummary.tsx`, `ConfirmDialog.tsx`, `CartSummary.tsx`, `MobileCartActions.tsx`, `MobileNumberInput.tsx`, `MobileCartList.tsx`, `MobileStickyActions.tsx`, `SearchBar.tsx`, `useKeyboardShortcuts.ts`, `CustomerSelect.tsx`, `ReceiptDialog.tsx`, `InvoiceTotals.tsx`, `sale-invoice-body.blade.php`, `payment-domain.ts`, `cart-domain.ts`, `unit-stepping.ts`, `SaleService.php`, `PurchaseService.php`, `CashLedgerService.php`, `PartyBalance.php`, `PartyLedgerService.php`, `CreateProductRequest.php`.

**Confirmed by exhaustive search** — `advance` across all of `app/` returns exactly one line (`PartyLedgerService.php:197`), proving there is no backend writer. Command-palette symbols across all of `resources/js` return nothing, proving the `⌘K` badge is orphaned.

**Runtime-measured** (read-only; no transaction submitted, no financial row written): the drawer geometry under a simulated `--kb-inset`, the 390×48px Confirm/sticky-bar overlap, the 127px off-viewport drawer top at 360×800, and the drawer row ordering. These were captured with Playwright against the running dev server.

**Not verified** — the `⌘K` badge may be intended for a planned global search; nothing in the repository confirms that. Whether `sales.credit` is genuinely withheld from salesmen in production company overrides is a configuration question, not a component one. No physical Android device was used; the keyboard inset was simulated by publishing `--kb-inset` directly, which reproduces the layout but not real keyboard behaviour.

**Repository safety** — branch and HEAD unchanged; `git status` shows the same 360 entries as at audit start (51 under source paths, all pre-existing M3.1 work). No file was created, edited or deleted in `app/`, `resources/`, `routes/`, `bootstrap/`, `config/`, `database/` or `tests/`. The only artifact is this document. No dependency was installed; no migration was written; no test was modified; Git state was not altered.
