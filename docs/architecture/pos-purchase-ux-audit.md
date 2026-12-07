# POS & Purchase Bill — UX, Functional & Keyboard Audit

**Status:** read-only audit. No application source, schema, config, or data was changed.
**Branch:** `variation/clothing-erp` · **HEAD:** `2eddb1c42624efa65ca667e60a1f7f80b4e4141e` (unchanged)
**Method:** source trace of every path below + backend test execution (`php artisan test`).
**Not performed:** mutating browser flows. Playwright is configured to *never* boot Laravel and always points at `127.0.0.1:8000`, which is the **dev** database. Recording a sale/purchase there would write real financial rows, which this audit is forbidden to do. Every "runtime" claim below is therefore derived from code paths plus passing backend tests, and is marked where unverified.

---

## A. Executive Summary

**Backend financial core: healthy.** 24 integrity tests pass covering overpayment/change, partial payment, walk-in credit rejection, credit permission, purchase payables, supplier requirement, bill discount, ledger method, cross-company customer rejection, and payment idempotency. The money engine is not the problem.

**The problems are concentrated in the UI layer**, and three of them can produce wrong books:

1. **Unit switching silently keeps the old quantity.** Changing a POS line from "Pack of 10 kg" to "Gram" leaves `2` in place — 2 packs becomes **2 grams**. Base quantity drops 20,000 → 2 without warning, and the server cannot catch it because it recomputes from the same submitted numbers. This is the highest-risk defect found.
2. **Purchase Bill has no double-submit protection at all.** `saving` is set but never read, there is no idempotency key, and `invoice_ref` is regenerated per call, so a double tap creates **two bills, double stock, double payable**.
3. **"Empty amount" means opposite things in two layers.** POS submits an empty field as *fully paid*, while the drawer and confirm dialog display *0 received / full balance* and the button reads "Complete as Credit Sale". In Purchase Bill the confirm dialog promises full payment while the POST sends `0`, producing a full supplier payable the operator never chose.

Beyond money: **supplier creation and product creation do not exist in the UI at all** (backend endpoints do), and a first-time purchase user is hard-blocked with no way to continue. Keyboard-first operation is close to non-existent: there is no shortcut to focus search, customer, or payment, and `Ctrl+Enter` has no input guard so it fires while typing.

**Top opportunities:** fix unit-switch quantity conversion; add purchase idempotency + disable-on-submit; unify the "empty amount" contract into one explicit value; then adaptive unit pills and a real keyboard map.

---

## B. Defect Register

| ID | Area | Issue | Reproduction | Expected | Actual | Sev | Evidence |
|---|---|---|---|---|---|---|---|
| D-01 | Units / POS | Switching unit does not convert quantity | Add 2 × "Pack of 10 kg", switch to "Gram" | Ask to convert, or convert 2 packs → 20,000 g | Qty stays `2`; base qty 20,000 → 2; line total and stock both move ×1000 | **P1** | `SaleBill.tsx:585-587`, `:611-613`; server recomputes `SaleService.php:281` |
| D-02 | Payment / Purchase | Double submit creates two bills | On tablet, tap "Record Purchase" twice | One bill | Two bills, 2× stock, 2× payable | **P1** | `PurchaseBill.tsx:158,402,434,441` (`saving` never read), `:396` no guard, `:401` timestamp ref, `:404-421` no idempotency key |
| D-03 | Payment / POS | Empty amount = "full paid" on submit but "credit" on screen | Rs. 1000 cart, clear the amount, tap button reading "Complete as Credit Sale" | Credit sale or validation error | Records a **fully paid** sale of 1000 | **P1** | `MobilePaymentDrawer.tsx:49-52,69` vs `SaleBill.tsx:812`, `ConfirmDialog.tsx:49` |
| D-04 | Payment / Purchase | Confirm dialog shows full payment, request sends 0 | Rs. 50,000 purchase, leave amount blank, confirm | Show 0 / require amount | Dialog says "Payment 50,000", POST sends `amount_paid: 0` → full payable | **P1** | `ConfirmDialog.tsx:49,107-122` vs `PurchaseBill.tsx:417`; `PurchaseService.php:104-121` |
| D-05 | Runtime / Purchase | No supplier creation anywhere | Purchase flow, zero suppliers | Create supplier in-flow | Hard block: "Please select a supplier" with no escape; cart is not persisted, so leaving loses the bill | **P1** | `PurchaseBill.tsx:43-133` (no create affordance), `:397`; cart is plain `useState` `:139` |
| D-06 | Runtime / both | No product creation anywhere, and no zero-result state | Search a product that does not exist | Offer "Create product" | Dropdown does not render at all (gated on `results.length > 0`) | **P1** | `SearchBar.tsx:103`; no create prop in `SearchBarProps:13-21` |
| D-07 | Payment / both | Mobile drawer never closes after success | Complete a sale on mobile | Drawer closes, receipt shows | Drawer stays mounted under the receipt, showing "Amount Due Rs. 0" | P2 | `SaleBill.tsx:748-760`, `PurchaseBill.tsx:423-433` — no `setShowMobilePayment(false)`; only 4 refs each |
| D-08 | Payment / Purchase | Success card shows Rs. 0 and "View" 404s | Record any purchase | Real total, working link | `grandTotal` recomputed from a cleared cart → 0; `receiptId` is `pur-<Date.now()>` | P2 | `PurchaseBill.tsx:941`, `:948`, `:425` |
| D-09 | Payment / POS desktop | No "Amount Applied" anywhere; change and balance mutually exclusive | Overpay then underpay | Both visible | `getPaymentDisplayState` returns exactly one branch | P2 | `payment-domain.ts:20-30`, `PaymentPanel.tsx:93-102` |
| D-10 | Payment / POS desktop | Quick-pay "None" not permission-gated | Salesman presses "None" on desktop | Disabled, like mobile | Allowed; server 422 after the dialog is dismissed | P2 | `PaymentPanel.tsx:109` vs `MobilePaymentDrawer.tsx:176`; `SaleService.php:374-380` |
| D-11 | Units / POS | Single-unit products still show a dropdown | Product with one selling unit | Static label "5 kg" | One-option `<select>` on desktop; on mobile POS the selector disappears entirely when there are zero selling units while desktop shows an empty dead select | P2 | `SaleBill.tsx:1029-1053`; `MobileCartList.tsx:123,153` |
| D-12 | Units / Purchase | Purchase offers only one pack | Product with 3 selling units | Choose pack size | Only the derived pack + base unit + custom | P2 | `PurchaseBill.tsx:188-192`, `:571-590` |
| D-13 | Units / both | Quantity step is wrong or inconsistent | "Per Gram" line on a kg product | Step 10 | Purchase desktop steps ±1 hardcoded; mobile keys on `baseUnitId` which is never set → always 1; POS real selling-unit ids always step 1 | P2 | `PurchaseBill.tsx:595,620`, `:756`, `:738-753`; `unit-stepping.ts` |
| D-14 | Runtime / POS | Created customer is not added to the list | Create customer, reopen dropdown | It is listed | Not listed until reload; the `push` is discarded | P2 | `SaleBill.tsx:280` (rebuilt per render), `:942-943` |
| D-15 | Runtime / POS | Validation errors are unreachable as JSON | Create a customer with a bad field | Field error | Generic "Could not create the customer"; timestamp/200 HTML path | P2 | `bootstrap/app.php:42-44`; `CustomerSelect.tsx:59-78` |
| D-16 | Runtime / both | Permission gates disagree with routes | Role with `contacts.create` but no `contacts.view` | Allowed | 403; product store needs `products.edit` while the map exposes `products.create`; salesmen lack `products.edit` | P2 | `routes/web.php:273,279,219`; `CompanyRolePermissionMap.php:15` |
| D-17 | Keyboard | `Ctrl+Enter` has no input/dialog guard, and double-acts in search | Focus search with results, press `Ctrl+Enter` | One action | Adds the highlighted product **and** opens Confirm Sale; also fires inside payment, discount, and price inputs and over open dialogs | P2 | `SaleBill.tsx:385-394`; `SearchBar.tsx:48` (no `ctrlKey` check) |
| D-18 | Keyboard | Purchase advertises `⌘⏎` but has no handler | Press it in Purchase Bill | Opens confirm | Nothing | P2 | `PaymentPanel.tsx:124-126`; `PurchaseBill.tsx` has no `ctrlKey`/`metaKey` (verified) |
| D-19 | Keyboard | No shortcuts for search / customer / payment | Any flow | F2/F3/F9 | None exist | P2 | no window listener except `SaleBill.tsx:385` |
| D-20 | Mobile | Payment drawer ignores the keyboard inset | 360×800, open drawer, focus amount | Input and Confirm visible | `--kb-inset` applied to the cart pane and sticky bar but **not** the drawer; no `dvh` | P2 | `MobilePaymentDrawer.tsx:79-83` vs `SaleBill.tsx:1221-1224`, `MobileStickyActions.tsx:58-63`, `MobileBottomSheet.tsx:42` |
| D-21 | Keyboard | Search focus refs are never attached | After a sale, focus should return to search | Focused | `focus()` is a silent no-op in both pages | P3 | `SaleBill.tsx:334,759`; `PurchaseBill.tsx:164,392,436` |
| D-22 | Keyboard | Search blur timer is never cleared | Tab away and back within 150 ms | List stays | Stale timer hides results; Tab into results loses focus | P3 | `SearchBar.tsx:81-83` |
| D-23 | Payment | `amount_paid` means *tendered* on the wire and *applied* in the DB | Type 1500 on a 1000 bill | One meaning | Submitted 1500, stored 1000, under one key name | P3 | `SaleBill.tsx:839` vs `SaleService.php:351,395` |
| D-24 | Payment / Purchase | `payment_status` computed against subtotal | Subtotal 1000, discount 100, paid 900 | "paid" | Sends "partial" (server ignores it and stores "paid") | P3 | `PurchaseBill.tsx:419` vs `:377` and `PurchaseService.php:95-107` |
| D-25 | Shared | Dead code shipped | — | — | `useKeyboardShortcuts` (0 importers), `BillResponsiveWrapper` (imported, never rendered), 3 prototype pages, duplicate `EditableQuantity`, `handleSearchKeyDown`, `purchaseBills = []` making last-cost UI unreachable | P3 | see §J |
| D-26 | Test | POS e2e never runs | `npm run test:e2e` | 3 tests | All skipped: selector `getByRole('option')` matches nothing (plain `<button>`, no roles) | P3 | `tests/e2e/pos-checkout.spec.ts:7,21,36,48`; `SearchBar.tsx:110-125` |

Severity key: **P0** critical data/financial/security · **P1** broken workflow or serious operational problem · **P2** significant usability issue · **P3** minor.

No P0 was found. The backend rejects every dangerous state; the P1s are UI-layer failures that either corrupt a legitimate operator action (D-01, D-02) or lie about what will be recorded (D-03, D-04).

---

## C. Payment Audit

### C.1 Sales (POS)

Input path: one `amountPaid` string (`SaleBill.tsx:306`) shared by the desktop `PaymentPanel`, the mobile `MobilePaymentDrawer`, and the confirm dialog.

**What is posted** (`SaleBill.tsx:839`): `amount_paid` only. `amount_tendered` is accepted by the request (`CreateSaleRequest.php:40`) but never sent, so the server falls back to `$data->amountTendered ?? $data->amountPaid` (`SaleService.php:351`).

**What the server does** (`SaleService.php:347-402`) — correct:

```
tendered  = amount_tendered ?? amount_paid
applied   = min(tendered, grandTotal)
change    = max(0, tendered - grandTotal)
outstanding = max(0, grandTotal - applied)
status    = paid | partial | unpaid
```

Persisted split: `amount_paid = applied`, `amount_tendered = tendered`, `change_amount`, `outstanding_balance`. Only `applied` reaches the cash ledger (`:455`). Change is **never** a financial transaction — `CashLedgerService::CASH_TYPES` is `collection|payout|refund|adjustment`. That is financially right.

Guards (`:366-380`): any outstanding balance requires a customer; a fully-unapplied sale additionally requires the `sales.credit` permission.

| Scenario | Drawer shows | Server records | Verdict |
|---|---|---|---|
| 8,000 / 8,000 | Change 0, Remaining 0 | paid 8,000, change 0 | ✅ |
| 8,000 / 10,000 | Change 2,000, Remaining 0 | paid 8,000, tendered 10,000, change 2,000 | ✅ financially; **no give-change action** |
| 8,000 / 5,000 + customer | Remaining 3,000, "Complete with Balance" | partial 5,000, outstanding 3,000 | ✅ |
| 8,000 / 0 + customer + permission | "Complete as Credit Sale" | unpaid 0, outstanding 8,000 | ✅ |
| 8,000 / **blank** | "Remaining 8,000", "Complete as Credit Sale" | **paid 8,000** | ❌ **D-03** |

**Change handling (the reported Android complaint).** Change is display-only and terminal. There is no "give change", no denomination helper, no cash-drawer action, no rounding — confirmed absent from the drawer, the desktop panel, the confirm dialog, `CASH_TYPES`, and `routes/web.php`. What is actually missing is *legibility*, not an action: the drawer never shows **amount applied**, so an operator seeing "Change Rs. 2,000" has nothing to reconcile against "Amount Received Rs. 10,000". The receipt (`ReceiptDialog.tsx:111-128`) does show Applied / Change / Remaining.

**Double submit:** guarded three ways — `submitting` state (`:315,805,818`), all three surfaces disabled while processing, and a server-side idempotency key (`:821`, `SaleService.php:152-161,495-524`) with a fingerprint covering items and amounts. Solid.

**Methods:** exactly one per document. No split tender, no per-method amounts, no schema for it.

### C.2 Purchases

Same tendered→applied conversion (`PurchaseService.php:97-121`), correctly applied to the **discounted** total (`:95`). Supplier is mandatory (`CreatePurchaseRequest.php:22`), so an unpaid bill is an ordinary payable — `canCredit` is hardcoded true (`PurchaseBill.tsx:917`), which is a correct reading of the domain.

| Scenario | UI shows | Server records | Verdict |
|---|---|---|---|
| 50,000 / 30,000 | Remaining 20,000 | partial 30,000, outstanding 20,000 | ✅ |
| 50,000 / **blank** | Dialog: "Payment 50,000", no outstanding row | **unpaid 0**, outstanding 50,000 | ❌ **D-04** |
| 1,000 − 100 disc / 900 | Drawer: "Complete Purchase" | paid 900, outstanding 0 | ✅ (posted `payment_status` is wrong but ignored) |

**No double-submit protection**: `saving` is set at `:402` and cleared at `:434/441` but never passed to any surface and never read anywhere in the file. No idempotency key. `invoice_ref` is `PREFIX-<Date.now()>` regenerated on each call, so a retry produces a *different* ref and passes `Rule::unique` — the duplicate is not even detectable after the fact.

---

## D. Unit UX Audit

### D.1 What exists

Two separate unit systems already coexist and must not be merged:

- **Selling units** — `products.selling_units` rows (`id`, `name`, `quantity`, `sale_price`). POS uses these.
- **Custom measurement options** — synthesised per `measurementType` from the base unit: `__custom_gram/kg/ml/liter/cm/meter` with factors from `ProductUnitService::getMeasurementOptions()`. POS builds them inline (`SaleBill.tsx:524-559`); Purchase uses `@/lib/units` with different copy but identical ids/factors. The server validates against the same ids (`SaleService.php:216-223`), so parity is real.
- **Purchase pack** — synthesised from the *first* selling unit (`PurchaseBill.tsx:188-192`).

### D.2 Conversion correctness — the critical gap

Changing a unit recalculates price, line total, and base quantity, but **not the displayed quantity**:

```ts
// SaleBill.tsx:611-613  (regular branch)
baseUnitQuantity: su.quantity,
baseQuantity: c.packagingQuantity * su.quantity,
unitPrice: su.salePrice,
total: c.packagingQuantity * su.salePrice,
```

`packagingQuantity` is untouched in both branches. So:

| Product | Before | After switching | Base qty | Result |
|---|---|---|---|---|
| 1 unit (kg) | — | no control at all (mobile) / dead dropdown (desktop) | — | needs the adaptive rule |
| 2 units (Piece / Pack-10) | 2 Pack | 2 Piece | 20 → 2 | 10× silent loss |
| 2 units (kg / Pack-10kg) | 2 Pack | Gram | 20,000 → **2** | 1000× silent loss, price ×1000 |
| 3 units | 3 options | — | — | one dropdown is fine here |
| 5 units | 5 + 4 custom | — | — | dropdown + optgroup is the only sane control |

The server cannot defend this: `SaleService.php:281` computes `baseQty = packagingQuantity * baseUnitQuantity` from the *same* submitted numbers, and the price check at `:269` only fires on an unpermitted override. Purchases behave identically (`PurchaseBill.tsx:281-315`).

Manual price overrides are correctly dropped on unit change (`:591-595`), matching the server's override check.

### D.3 Recommended adaptive selector (not implemented)

| Units available | Control | Rationale |
|---|---|---|
| 0 | static base-unit label `5 kg` | today: desktop renders an empty select, mobile renders nothing — pick the mobile behaviour |
| 1 | static label `5 kg` | removes a dropdown with one option on every line |
| 2 | two segmented pills `[KG] [Gram]` | one tap, no popup, no keyboard |
| 3+ | compact `Select` with the existing `optgroup` for custom options | already correct |

Required component change: one `UnitSelector` taking `{options, value, onChange, quantity, step}` that (a) hides itself below two options, (b) **converts quantity on change** (`newQty = oldQty * oldFactor / newFactor`) or, where that is wrong for the domain, asks for confirmation, and (c) derives the step from the selected unit instead of the current three heuristics. Regression risk: `SaleService`'s price-mismatch guard and `manual_price_override` flag, plus the receipt snapshot which stores `packagingName`/`baseUnitQuantity` at sale time.

---

## E. Runtime Creation Audit

| Workflow | Affordance | Endpoint | Wired | Blocking gap |
|---|---|---|---|---|
| Customer (POS) | ✅ `CustomerSelect.tsx:129-137` | `POST /contacts` | Partial | list not refreshed; JSON errors unreachable |
| Supplier (Purchase) | ❌ none | exists, reusable | No | entire UI missing |
| Product (POS) | ❌ none | `POST /inventory` (201 JSON) | No | no UI, no zero-result CTA |
| Product (Purchase) | ❌ none | same | No | same |

**Customer (POS).** Posts `{type:'person', roles:['customer'], name, phone, address}` with `Accept: application/json` but **no `X-XSRF-TOKEN`** — it survives only because Laravel's origin check accepts `Sec-Fetch-Site: same-origin`. It selects the record correctly via `onChange(created)`. The `onCreated` push into `posCustomers` is discarded because that array is rebuilt from Inertia props on every render (`SaleBill.tsx:280`), so the customer is missing from the dropdown until a page reload. Cart survives (raw `fetch`, no Inertia visit; cart is also mirrored to `sessionStorage`).

**Errors are unreachable as JSON.** `bootstrap/app.php:42-44` sets `shouldRenderJsonWhen(fn ($r) => $r->is('api/*'))`, so a 422 on `/contacts` or `/inventory` is rendered as a redirect, which `fetch` follows to a **200 HTML** page. `response.ok` is true, `response.json()` throws, and the caller shows one generic message. The `body.errors` parser in `CustomerSelect.tsx:60-62` is dead code. This alone makes any future inline-create UX unreliable.

**Product.** `ProductController::store` has a `wantsJson()` branch returning 201 with `{id, name, sku, base_unit_id, stock_quantity, selling_units}`. It has **zero frontend callers**. If wired it would still need: `sku` and `base_unit_id` are `required` (`CreateProductRequest`), the route requires `products.edit` (not the `products.create` the legacy map advertises), `/inventory` is behind `inventory.view`, and the payload omits `unit_id`/`quantity`/`purchase_cost` which the POS normalizer (`SaleBill.tsx:263-270`) requires — `defaultSU.quantity` would become `undefined`. Stock: `ProductService::create` sets `stock_quantity = 0` and only moves inventory when the payload carries `stock_quantity > 0`, so a minimal create does not invent stock — the controller comment "product creation never moves inventory" is however too absolute.

**Important asymmetry:** POS persists its cart to `sessionStorage`; **Purchase Bill does not** (`cart` is plain `useState`). Because supplier creation is absent, a first-time purchaser must navigate to `/contacts/create` and will **lose the whole bill**. That combination is what makes D-05 a P1 rather than a feature request.

---

## F. Keyboard-First UX Proposal

### F.1 Existing shortcuts (all verified)

| Keys | Where | Action | Guard |
|---|---|---|---|
| `Ctrl/Cmd+Enter` | `SaleBill.tsx:385-394` (window) | open Confirm Sale | `cart.length > 0` only — **no target, no dialog check** |
| `ArrowDown/Up` | `SearchBar.tsx:38-47` | highlight result (wraps) | only when results visible |
| `Enter` | `SearchBar.tsx:48-55` | add highlighted product | **does not check `ctrlKey`** → see D-17 |
| `Escape` | `SearchBar.tsx:56-60` | clear + hide results | no `preventDefault` |
| `Enter`/`Escape` | price & discount editors (`SaleBill.tsx:712-722`, `PurchaseBill.tsx:267-270`), qty editors (`MobileCartList.tsx:56,94`, `EditableQuantity.tsx:30`, `PurchaseBill.tsx:610`) | commit / cancel | input-scoped, correct |

`Ctrl+Enter` in Purchase Bill: **absent**, despite the `⌘⏎` hint rendered by the shared panel.

`useKeyboardShortcuts.ts` exists as the "shared" implementation and is **imported by nothing**. It also lacks a target guard, so adopting it as-is would inherit D-17.

### F.2 Proposed map (for approval, not implemented)

| Action | Key | Notes |
|---|---|---|
| Focus product search | `F2` — or `/` | `F2` is browser-safe; `/` collides with typing |
| Open customer/supplier picker | `F3` | must not fire while a dialog is open |
| Focus quantity of last line | `F4` | |
| Open payment | `F9` | |
| Complete transaction | `Ctrl+Enter` | keep, **add** `e.target` guard and skip when any dialog/drawer is open |
| Close dialog / cancel edit | `Escape` | already per-input; needs one dialog-level owner |
| Add highlighted result | `Enter` | must `return` when `ctrlKey`/`metaKey` is set |

Guard rules to codify: ignore when the event target is `input`/`textarea`/`select`/`[contenteditable]` for *global* keys only (F-keys); `Escape` must never clear the cart; `Enter` must never submit a transaction; one confirmation path only.

### F.3 Keyboard-only journey (target)

`F2` → type → ↓/↑ → `Enter` → `F4` → qty → `Tab` to unit pills → `F3` customer → `F9` payment → amount → `Ctrl+Enter` → done. Today only the middle of this works (search arrows, `Enter` to add, `Ctrl+Enter` at the end) — everything that moves focus between regions is missing, and the two `focus()` calls that exist target a ref that is never attached.

---

## G. POS UX Recommendations (priority order)

1. Convert quantity on unit change (D-01) — the only defect here that can silently misprice a sale.
2. Make the "empty amount" contract explicit: send `amount_paid: 0` or block, don't send `grandTotal` (D-03).
3. Guard `Ctrl+Enter` against inputs and open dialogs; make `SearchBar` ignore modified `Enter` (D-17).
4. Close the payment drawer on success (D-07).
5. Show Amount Applied in the drawer and the desktop bar; render change and remaining together (D-09).
6. Permission-gate the desktop "None" button (D-10).
7. Attach `searchInputRef` so focus returns to search after a sale (D-21).
8. Adaptive unit selector: hide at ≤1, pills at 2, select at 3+ (D-11).
9. Refresh the customer list after inline creation (D-14) and add a zero-result create CTA (D-06).

## H. Purchase Bill UX Recommendations

1. Disable every submit surface while `saving`, and add a checkout idempotency key mirroring `sales` (D-02).
2. Stop sending `0` for a blank amount, or require an explicit amount (D-04).
3. Add supplier creation in the supplier combobox; persist the cart to `sessionStorage` like POS (D-05).
4. Fix the success card total and the "View" link (D-08).
5. Honour the advertised `Ctrl+Enter`, or remove the `⌘⏎` hint (D-18).
6. Offer all selling-unit packs as purchase packs (D-12).
7. Use one quantity-step rule shared with POS (D-13).
8. Close the drawer on success (D-07).

## I. Mobile UX Recommendations

- Add `--kb-inset` + `100dvh` to `MobilePaymentDrawer` (it is the only bottom surface without it) — D-20. This is very likely the root cause of the reported Android payment complaint: the amount input and Confirm sit at the bottom of a `fixed bottom-0` panel with no inset, so the keypad covers them, and there is no `scrollIntoView`.
- Sticky one-handed actions are already correct (`MobileStickyActions`); reuse that pattern for the drawer footer.
- Payment as a dedicated bottom sheet is already the shape — it needs inset handling, not a redesign.
- Two-unit pills are a touch-target win; keep ≥ 40 px.
- No physical Android/iOS device verification was performed.

## J. Shared Component Recommendations

**Genuinely shared today (keep):** `TransactionSearchBar`, `PaymentPanel`, `ConfirmTransactionDialog`, `ConfirmClearDialog`, `MobileCartList`, `MobileCartActions`, `MobilePaymentDrawer`, `features/mobile/*`.

**Dead — delete, don't extend:**
- `features/transactions/keyboard/useKeyboardShortcuts.ts` (0 importers)
- `features/billing/BillResponsiveWrapper.tsx` (imported by both pages, rendered by neither)
- `Pages/pos/_SaleBillPrototype.tsx`, `Pages/purchases/_PurchaseBillPrototype.tsx`, `Pages/inventory/components/_ProductFormPrototype.tsx` (still bundled via `import.meta.glob`; two import the abandoned `react-router-dom`)
- `Pages/pos/salebill/components/EditableQuantity.tsx` (byte-identical duplicate of the live `Pages/pos/components/`)
- `handleSearchKeyDown` (`SaleBill.tsx:725-734`, never wired), `PAYMENT_METHODS` (`:129-155`, unused), `purchaseBills = []` (`PurchaseBill.tsx:198`) which makes the entire last-cost/margin-alert UI unreachable

**Worth one new shared component, in this order:**
1. `UnitSelector` — used by both screens, owns hide/pills/select **and** quantity conversion. Justified: it is the only place where a wrong implementation can corrupt money.
2. Focus/shortcut layer — one hook, with the target guard, replacing the unguarded inline listener. Justified: D-17 is a correctness bug of duplication.
3. `PartyCombobox` — POS has `CustomerSelect`, purchase has an inline `SupplierCombobox` with no create path. Sibling, not identical: share the shell (search, keyboard, empty state, create sheet), keep role, balance wording, and permission checks specific.

**Do not merge:** the payment-method tables (`DEFAULT_METHODS`, `METHOD_COLORS`, inline arrays), the `Th`/`Td` primitives across 3 files, or `handleQuickPay` copy in 2 live + 1 dead places — these are small, stable, and divergence is meaningful (purchases pay against the discounted total, sales do not).

## K. Proposed Implementation Roadmap

**Milestone 1 — Payment & checkout integrity (P1, no new UI)**
D-01, D-02, D-03, D-04, D-07. Pure correctness; add regression tests beside the existing 24.

**Milestone 2 — Runtime party/product creation**
D-05, D-06, D-14, D-15, D-16. Prerequisite: decide the JSON error contract (`bootstrap/app.php`). Add purchase cart persistence first — it is the cheapest fix and unblocks leaving the bill.

**Milestone 3 — Adaptive unit selection**
D-11, D-12, D-13. One `UnitSelector`, quantity conversion, step derived from the selected unit.

**Milestone 4 — Keyboard-first entry**
D-17, D-18, D-19, D-21, D-22. One shortcut layer with guards; attach the focus refs.

**Milestone 5 — Mobile interaction refinement**
D-20 and viewport verification on real hardware (360×800, 390×844, 430×932, 768×1024, 1440×900).

**Milestone 6 — Cleanup**
D-08, D-09, D-10, D-25, D-26. Remove dead files, fix the e2e selectors, surface applied/change/remaining consistently.

Keep Milestones 1 and 3 separate: one is arithmetic correctness, the other is a control redesign, and mixing them makes the diff unreviewable.

## L. Testing Evidence

- **Backend executed:** `php artisan test --filter="InlinePartyCreationTest|CreditSaleIntegrityTest|PurchasePayableIntegrityTest|PaymentIdempotencyTest"` → **24 passed, 88 assertions, 39.9 s** (test DB `invenos_testing`, isolated by `phpunit.xml` `force="true"`).
- **Existing coverage confirmed:** overpayment/change; payment does not rewrite the sale total; partial payment with/without customer; full-credit permission and salesman denial; purchase payables (partial, full unpaid, discount, method); supplier required; cross-company customer rejected; payment idempotency; inline party creation (6 tests).
- **Not executed, deliberately:** Playwright. It targets `127.0.0.1:8000` (dev DB), and the three POS specs are skipped anyway because `getByRole('option')` matches nothing in `SearchBar`. Any run would either mutate real financial data or silently skip.
- **Dev servers:** `php artisan serve` on :8000 and Vite on :5173 were already running at audit start; no `public/hot` file. I attached to nothing and started nothing.
- **Dimensions tested:** none (see above). All layout claims are from class names and primitive defaults.
- **Unverified:** actual keypad overlap on the drawer, z-order of the abandoned drawer versus the receipt dialog, physical Android behaviour, and any behaviour of `purchase_units` (no producer found in `Product::search`, so `purchaseConfig` on POS looks permanently undefined).

## M. Repository Safety

- Branch `variation/clothing-erp`, HEAD `2eddb1c` — identical before and after.
- Initial and final `git status` for `app/`, `resources/`, `routes/`, `bootstrap/`, `config/`, `database/` are **byte-identical**: the same 22 modified and 4 untracked files that were already present at audit start. No file was created, edited, or deleted under source paths.
- Only artifact created: this document.
- No migrations, no config edits, no dependency installs, no route or test changes, no temporary debug code left behind, no test-data writes.

---

## Open questions for the planning milestone

1. On unit switch, should quantity **convert** (2 packs → 20,000 g) or should the line be **cleared**? Converting preserves intent; clearing cannot corrupt. The current silence is the worst of both.
2. Should an empty amount mean "0 payable" or "must be filled"? The UI says both today (D-03, D-04).
3. Should `amount_tendered` be sent explicitly and `amount_paid` reserved for the applied amount? That would end the dual meaning in D-23 but touches receipts and reports.
4. Should purchases require `sales.credit`-style permission for a fully unpaid bill? Currently it is unconditional because a supplier is mandatory — worth confirming with the business.
5. Is JSON inline creation officially supported, or should these move to `api/*` so the exception handler can answer 422 properly?
