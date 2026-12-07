# Milestone 1 — Payment & Checkout Integrity

**Scope:** the four defects from `pos-purchase-ux-audit.md` that could record wrong financial or inventory data. No redesign, no new UX surface, no keyboard work.
**Branch:** `variation/clothing-erp`

---

## What changed

### 1. Purchase double submission and idempotency (D-02)

A double tap on a slow tablet created two bills, doubling stock and the payable. `saving` was set but never read, there was no idempotency key, and `invoice_ref` came from `Date.now()` and was regenerated per tap — so the unique rule could never catch the retry.

- Migration `2026_11_30_000001_add_checkout_idempotency_to_purchase_bills` adds `checkout_key` / `checkout_fingerprint` and a `(company_id, checkout_key)` unique index, mirroring `sales`.
- `PurchaseCheckoutFingerprintService` hashes the normalized intent. The invoice reference is **excluded** — the server generates it, so a retry must not look like a different bill.
- `PurchaseService::create($data, $checkoutKey = null)` replays the first bill on a repeat key, and converts a unique violation under concurrency into the same replay. A reused key with *different* contents throws `PurchaseCheckoutConflictException` (409) rather than silently succeeding.
- The server now owns `invoice_ref` (`prepareForValidation`), so a retry cannot slip past the unique rule.
- `saving` is wired to all three submit surfaces (desktop panel, confirm dialog, mobile drawer) and guards entry.
- The client drops the key when the bill content changes, so an edit becomes a new intent instead of a conflict.

Untouched behaviour: a submission without a key still creates a distinct bill, so two deliberate purchases are both recorded.

### 2. Blank payment amount (D-03, D-04)

The field meant opposite things in different layers. POS showed "0 received / full balance / Complete as Credit Sale" and then posted the full total; Purchase Bill's confirm dialog promised full payment while posting `0`, leaving a payable nobody chose.

The amount input's placeholder has always been the grand total, so **blank means "exactly the bill"**. That is now resolved in one place and used by every surface:

- `resolveTendered(raw, grandTotal)` in `domain/transactions/payment-domain.ts` — blank → bill total; `'0'` → zero; a typed amount is never replaced.
- `computeTenderSummary(received, total)` mirrors the server's arithmetic: `applied = min(received, total)`, `change`, `outstanding`. Invariant: `received = applied + change` and `total = applied + outstanding`.
- Wired into `SaleBill`, `PurchaseBill`, `MobilePaymentDrawer`, `PaymentPanel` and `ConfirmTransactionDialog`. The drawer's credit state now keys off `applied <= 0`, not the raw string.

An empty field therefore records a paid sale on both screens, matching what the operator sees. A deliberate zero is still the credit action.

### 3. Unit-switch quantity conversion (D-01)

Switching a POS line from "Pack of 10 kg" to "Gram" kept quantity `2` — 2 packs became 2 grams, a 1000× stock and price change the server could not detect because it recomputes from the same numbers.

- `convertQuantityOnUnitChange(quantity, fromFactor, toFactor)` in `domain/products/unit-quantity.ts` keeps the amount of product constant; invalid input degrades to the original quantity instead of `NaN`.
- Applied to all unit branches in both screens (POS: custom + regular selling unit; Purchase: base unit, custom, purchase pack). Quantity, base quantity and line total now move together.

### 4. Payment summaries show all four numbers (D-09)

`PaymentSummary` renders total, received, applied, change and remaining together. The drawer dropped the applied amount entirely; the desktop bar could show change *or* balance but never both, because `getPaymentDisplayState` returns exactly one branch. Change and outstanding are now independent, and the confirm dialog adds an "Applied" row whenever it differs from the amount received.

Also fixed while in the same code path: `PaymentPanel` takes `canCredit`, so the desktop "None" quick-fill is disabled for roles without `sales.credit` (it previously produced a server 422 after the dialog was dismissed); the mobile drawer closes on success; and the POS submit now blocks a credit sale or an unattributed balance *before* the round trip instead of losing the whole bill.

---

## Tests

**New backend — `tests/Feature/Purchases/PurchaseIdempotencyTest.php` (6):** replay creates one bill and one stock movement; reused key with different contents rejected; no key means distinct bills; server-generated reference; explicit tender records change without inflating the payable or the cash row; an omitted amount is zero.

**Extended backend — `tests/Feature/Sales/CreditSaleIntegrityTest.php` (+2):** an omitted amount is recorded as zero by the server (documenting why the UI must resolve blank itself); explicit tender records change without inflating `amount_paid`.

**New frontend — `tests/js/` (16, no new dependency):** `npm test` runs Node 22's type-stripped test runner. Covers the tender arithmetic and its invariants, blank vs. deliberate zero, junk input, float noise, and unit conversion across pack→gram, gram→pack, same-size units, reversibility and invalid factors.

Results:

| Suite | Result |
| --- | --- |
| `npm test` | 16 passed |
| Affected backend suites | 32 passed, 123 assertions |
| Full backend suite | 766 passed, 5 failed |
| `tsc --noEmit` | clean |
| `npm run build` | built |

The 5 failures are the pre-existing baseline and none touch these files: branding ×2, example route, profile account deletion, sale cascade.

---

## Deliberately not done

- **The purchase success card is unreachable.** `router.post('/purchases')` redirects to `purchases.show`, so Inertia never renders the in-page "Purchase Recorded" dialog. Its Rs. 0 total was therefore invisible in practice. I captured the total before clearing the cart and removed the dead `receiptRef` state, but did not add flash plumbing or a `_stay` path — that is a UX decision for a later milestone, and the POST now correctly lands on the saved bill.
- **No `_stay` equivalent for purchases**, so the report's D-08 "View 404s" no longer applies: the flow navigates to the real bill.
- Unit *selector* redesign (pills for two units) — that is Milestone 3; this milestone only makes the existing dropdown safe.
- Keyboard shortcuts, runtime creation, and mobile keyboard inset — later milestones.

## Risk notes

- A blank amount now means "paid in full" on both screens. That is the existing placeholder contract and the common case, but a cashier who clears the field *intending* a credit sale must type `0` or press "No Payment". The drawer states the outcome on its button, so the two cannot disagree.
- The purchase idempotency key lives in component state only. A full page reload starts a new intent, which is correct for a purchase but does mean recovery after a hard refresh is not deduplicated.
- `amount_paid` still carries a dual meaning on the sales wire (tendered on the way in, applied in the database). Fixing the name would touch receipts and reports; not attempted here.
