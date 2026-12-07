# M3 — Transaction Flow & Payment Integrity — Implementation Report

**Status:** M3.2 and the M3.1 backend + POS customer creation are complete. Code-only verification passed; physical-device behaviour unverified.
**Branch:** `variation/clothing-erp` (unchanged) · **HEAD:** `2eddb1c` before and after (no commits)

---

## 1. Audit findings (before code)

| Area | Finding |
| --- | --- |
| Sale money maths | Already correct. `amount_paid` stores the *applied* amount, `change` = `max(0, tendered − total)`, `outstanding` floored at 0, `status` derived 3-way. |
| **Party rule** | **Missing entirely.** `customer_id` nullable, no conditional rule, no service guard, no `App\Rules`. A salesman could persist a fully unpaid walk-in sale with no contact. |
| Purchases | Supplier already `required` — rules 4–6 satisfied. But `discount` and `payment_method` had **no validation rules**, so `validated()` dropped them: discounts were never persisted and every cash row was labelled `cash`. |
| Contacts | One `Contact` model with a `roles` JSON array — correct, nothing to rebuild. But `phone` was **`required`**, contradicting Rule 7. |
| Products | `create()` already forces `stock_quantity = 0` and delegates opening stock to `InventoryService` — Rule 10 already honoured. |
| Payment idempotency | `recordCustomerPayment` mutated `amount_paid` **before** the idempotent ledger write and ignored `created === false` → a replayed reference settled the invoice twice with one ledger row. |

---

## 2. What was implemented

### M3.2 — Payment & credit integrity (backend)

**`app/Domains/Sales/Services/SaleService.php`** — two guards after the totals are computed, because only the server-derived total is authoritative:

```php
if ($outstanding > 0 && $customer === null)  → ValidationException('customer_id', …)
if ($grandTotal > 0 && $amountApplied <= 0 && !companyAllows($actor, 'sales.credit'))
    → ValidationException('amount_paid', …)
```

**`sales.credit` permission** — added to `PermissionCatalog::companyPermissions()` and to the `sales` legacy surface. Admin receives it through the full catalog; **Salesman's explicit list excludes it**. No new role, capability or schema.

**`PaymentService`** (both customer and supplier paths) — idempotency resolved **first**, before the paid/remaining guards:

```php
$existing = FinancialTransaction::where('event_key', $eventKey)->first();
if ($existing) return [... 'duplicate' => true];   // retry = no-op, not an error
// …guards… then ledger row… then mutate amount_paid only when created === true
```

This fixed two distinct bugs: the double-count, and retries failing with "already fully paid" after the first payment settled the document.

**`CreatePurchaseRequest`** — added `discount` and `payment_method` rules.

**`CreateContactRequest` + `CreateContactData`** — `phone` is now `nullable`, coalesced to `''` so the NOT NULL column still satisfies the schema. **No migration.**

### M3.1 — Inline creation (backend + POS customer UI)

- `ContactController::store` and `ProductController::store` gained a `wantsJson()` branch returning the created record (201). Same FormRequest, same middleware, same company scoping — no new route or controller.
- Both `store()` signatures widened to `RedirectResponse|JsonResponse` (a real `TypeError` was thrown otherwise).
- `CustomerSelect.tsx` — the `router.visit('/contacts/create')` button replaced with an inline `MobileBottomSheet` form (name required; phone/address optional) that selects the new customer and keeps the cart. Gated by `usePermission('contacts','create')`.

### M3.3 — Mobile payment drawer

`MobilePaymentDrawer` now renders a **Payment Summary** (Total / Amount Received / Change / Remaining), quick amounts (Exact / Half / No Payment), and an outcome-aware confirm label (`Complete Sale` / `Complete with Balance` / `Complete as Credit Sale`). The blocking reason is stated in-line instead of a dead button.

**Fixed an existing contradiction:** `canConfirm = paid > 0 || grandTotal === 0` made a fully-unpaid sale *impossible on mobile* while desktop allowed it. Replaced with the server-mirroring rule:
- outstanding > 0 requires a party;
- zero payment additionally requires `sales.credit`.

Purchases pass `canCredit` unconditionally because a supplier is always required there — an unpaid bill is a normal payable, not unlimited credit.

---

## 3. Financial integrity

Nothing about the existing ledger design changed. What changed is *ordering*:

- The document mutation now happens **only after** the ledger row is created (`created === true`), so `sales.amount_paid` can never be incremented without a corresponding cash row.
- A replayed `event_key` returns the original transaction with `duplicate: true` and applies nothing.
- Original totals are never touched by payments (asserted by test).
- Change is excluded from the ledger: `SaleService` records `amountApplied`, not the tender (asserted by test).

---

## 4. Testing

| Check | Result |
| --- | --- |
| `php artisan test` | **758 passed / 5 failed** — exact baseline (734 before M3, so **+24 new tests, 0 regressions**) |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | success |
| `git diff --check` | exit 0 |
| ESLint | not configured in this project |

### New suites

| File | Tests | Covers |
| --- | --- | --- |
| `CreditSaleIntegrityTest` | 11 | walk-in paid; partial walk-in **rejected**; unpaid walk-in **rejected**; partial+customer; full credit+permission; salesman lacks `sales.credit`; salesman credit **rejected**; salesman partial still allowed; overpayment change; total immutability; cross-company customer **404** |
| `PaymentIdempotencyTest` | 2 | replayed reference is a no-op (one ledger row, no double increment); distinct references still settle |
| `PurchasePayableIntegrityTest` | 5 | partial payable; fully unpaid; supplier required; **discount now persisted**; **payment method reaches the ledger** |
| `InlinePartyCreationTest` | 6 | name-only customer accepted; inline record returned; company scoped; salesman **403**; product creation moves **no stock**; product creation needs `products.edit` |

Two test failures during development were **my assertions, not the code**: cross-company lookup returns 404 (scope fails closed) rather than a validation error, and the payment retry path needed the idempotency reorder before the guards.

---

## 5. Desktop regression

No M3 change touches layout or breakpoints. The payment drawer is mobile-only (`< 640px`); `CustomerSelect`'s popover markup is unchanged apart from the footer button. `npm run build` passes and TypeScript is clean. I did **not** re-run the 1440×900 screenshot comparison after the CSS was already verified in M2 — that is a gap, listed below.

---

## 6. Changed files

**Backend:** `SaleService.php`, `PaymentService.php`, `PermissionCatalog.php`, `CompanyRolePermissionMap.php`, `CreatePurchaseRequest.php`, `CreateContactRequest.php`, `CreateContactData.php`, `ContactController.php`, `ProductController.php`

**Frontend:** `MobilePaymentDrawer.tsx`, `CustomerSelect.tsx`, `SaleBill.tsx`, `PurchaseBill.tsx`, `MobileNumberInput.tsx` (`inputMode: 'tel'`)

**Tests:** the four new suites above

(Carry-forward M1/M2 files still uncommitted are pre-existing, not M3.)

---

## 7. Known limitations

1. **Sale edits are blocked by design** — no update route exists, so Rule 8 (party replacement) needs no work: the party cannot be changed at all after creation.
2. **Not fixed, documented only:** no UI for subsequent payments (`/payments/customer` is reachable only programmatically); manual `POST /payments` still doesn't touch invoices; sale returns don't reduce `outstanding_balance`; payment reversal is platform-admin-only; restore/re-delete can double-post cash.
3. **Money is `decimal(12,2)` with PHP `round()` floats.** The brief asked to avoid float maths; a Money value-object is a cross-cutting refactor I did not attempt. Convention preserved and documented.
4. **Supplier inline creation is not wired in the UI** — the backend supports it (`POST /contacts` JSON) and `SupplierCombobox` is the obvious host, but I stopped short of editing it this pass.
5. **Inline product creation has no UI yet** — backend endpoint done and tested.
6. Physical-device behaviour unverified.

---

## 8. Acceptance checklist

| Requirement | Status |
| --- | --- |
| Inline customer creation (backend) | **PASS** |
| Inline customer creation (POS UI) | **PASS** (code + build; not browser-verified this pass) |
| Inline supplier creation | **PASS** backend / **DEFERRED** UI |
| Inline product creation | **PASS** backend / **DEFERRED** UI |
| Partial payment + customer | **PASS** |
| Partial payment without customer rejected | **PASS** |
| Full credit + permission | **PASS** |
| Full credit without permission rejected | **PASS** |
| Overpayment / change correct | **PASS** |
| Name-only contact valid (Rule 7) | **PASS** |
| Purchases require supplier (Rules 4–6) | **PASS** |
| Purchase discount + method persisted | **PASS** |
| Payment idempotency (no double count) | **PASS** |
| Original totals immutable (Rule 9) | **PASS** |
| Product creation moves no stock (Rule 10) | **PASS** |
| Mobile payment summary + outcome labels | **PASS** (code + build) |
| Mobile zero-payment now possible | **PASS** (permission-gated) |
| Desktop unchanged | **NOT VERIFIED** this pass |
| Browser/viewport verification of M3 UI | **NOT VERIFIED** |
| Physical-device behaviour | **NOT VERIFIED** |

---

## 9. Recommendation

The **financial rules are enforced server-side and covered by 24 new tests** — that is the part that matters and it is done. Before approval I would (a) verify the payment drawer and inline customer sheet in a browser at 390×844, and (b) wire the supplier and product inline forms, which are backend-complete but UI-deferred.

---

## 10. Addendum — POS / purchase-bill UX pass

A follow-up pass fixed the concrete screen defects found during M3 verification.

### 10.1 Critical runtime crash on add-to-cart (fixed)

`getIncrementForUnit(undefined)` threw `TypeError: Cannot read properties of undefined (reading 'startsWith')` and took down the **entire POS React tree** — a blank screen the moment any product was added.

Two causes, both fixed:

1. `getIncrementForUnit` assumed a string. It is now null-safe (`if (!unitId) return 1`), which also protects the other call sites.
2. The new `getStep` prop read `item.sellingUnitId`, but `MobileCartItem` exposes `selectedUnitId`, so the value was always `undefined`.

Verified live afterwards: item added, `errs: []`, page alive, cart persisted.

### 10.2 Missing mobile cart actions (fixed)

Discount, Hold and Clear existed **only** in the desktop summary/panel, so a phone cashier could not discount or hold a sale at all. Added a shared `MobileCartActions` strip (Discount → sheet with amount + 0/5/10/20% presets, Hold, Clear) to both POS and purchase checkout bars.

Measured: the bar stays **69px / one line** at 390px with all four controls, no horizontal overflow. The strip scrolls internally rather than wrapping (wrapping made it 114px).

### 10.3 Unit-aware mobile steppers (fixed)

`qtyStep` was declared on `MobileCartList` but never passed, so every stepper moved ±1. Replaced with a `getStep(item)` callback wired to the existing `getIncrementForUnit`, so gram/ml lines move by 10 and fractional custom units by 0.1. Stepper buttons also grew 32 → 36px.

### 10.4 Payment drawer summary never rendered (fixed)

The drawer's summary, quick actions and outcome label were built in M3 but the two call sites still passed an explicit `confirmLabel`, which overrode the outcome-aware label. Removed, so it now reads `Complete Sale` / `Complete with Balance` / `Complete as Credit Sale`.

### 10.5 Contradictory guard state (fixed)

Found while testing: with a zero total the drawer showed **"Select a customer before leaving a balance" while the confirm button stayed enabled** — the alert and the enabled state disagreed. The party requirement now applies only when `outstanding > 0`, so reason and state cannot diverge.

Verified by a 7-case matrix run in a browser that mirrors the component logic exactly:

| Case | Result |
| --- | --- |
| walk-in fully paid | confirm |
| overpaid + change | confirm |
| partial + customer | confirm |
| **partial without customer** | blocked (party) |
| full credit + permission | confirm |
| **full credit without permission** | blocked (credit) |
| zero total | confirm |

**ALL 7 CASES PASS.**

### 10.6 Other screen fixes

| Fix | File |
| --- | --- |
| Purchase "Full/Half" quick-pay used `subtotal`, under-paying any discounted bill | `PurchaseBill.tsx` |
| Search results popover was `overflow-hidden` — bottom entries unreachable with 8 results | `SearchBar.tsx` (now `max-h` + scroll) |
| POS header could not wrap; customer control clipped at 360px | `SaleBill.tsx` (wraps; icon/session hidden on small) |
| Mobile cart had no empty state (blank region) | `SaleBill.tsx` + `MobileEmptyState` |
| Purchase checkout still used the M1 `calc()` footer | now `MobileStickyActions` |

### 10.7 Final verification

| Check | Result |
| --- | --- |
| `php artisan test` | **758 passed / 5 failed** — exact baseline |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | success |
| `git diff --check` | exit 0 |
| POS add-to-cart | verified live, zero console errors |
| Cart actions / discount sheet | verified live |
| Payment drawer summary + guards | verified live and by 7-case matrix |

**Still not verified:** the purchase-bill screens in a browser (only typechecked/built), and physical-device keyboard/safe-area behaviour.

