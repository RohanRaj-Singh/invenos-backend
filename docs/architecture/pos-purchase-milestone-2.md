# Milestone 2 — Runtime Party & Product Creation

**Scope:** the operator should never have to leave an active transaction because a customer, supplier, or product does not exist. Plus the two blockers behind that: JSON error negotiation and the dead e2e selectors.
**Branch:** `variation/clothing-erp`

---

## What changed

### 0. Prerequisites (done first, deliberately)

**JSON errors were unreachable.** `bootstrap/app.php` replaced Laravel's JSON negotiation with `$request->is('api/*')`, so a 422 on `/contacts` or `/inventory` was rendered as a 302 that `fetch` followed, arriving as **200 HTML**. Every inline-create caller got one generic message and the `body.errors` parser was dead code. The callback now also honours `$request->expectsJson()`. Inertia does not send an Accept header that satisfies it, so its navigations still redirect exactly as before.

**The three POS e2e tests never ran.** `SearchBar` rendered plain `<button>`s, so `getByRole('option')` matched nothing and each test skipped itself via `test.skip(...)`. The list now carries `role="listbox"` and its rows `role="option"`/`aria-selected`. A fourth test covers the blank-amount contract from Milestone 1. These still need a live app to execute — see Testing.

**Permission names disagreed with the routes.** The catalog defines `products.create`, but the store route and form request demanded `products.edit`. Store, the create form, inline creation and `generate-sku` now all use `products.create`; the FormRequest matches. No role gained a new right — `Admin` already holds every permission and `Salesman` holds neither.

**Group view-gates blocked create-only roles.** `/contacts` and `/inventory` carried `company.permission:contacts,view` / `inventory,view` at the group level, so a role granted `create` without `view` could see the button (which checks `create`) and then get a 403. Both groups now gate the capability only, with `view` applied per route. This is the same class of bug the audit filed as D-16.

### 1. Customer creation in POS (D-14)

The flow worked but the created customer vanished: `posCustomers` was rebuilt from Inertia props on every render, so the `push` in `onCreated` was discarded and the customer was missing until a page reload.

Created customers are now held in state and merged into the derived list. The permission check moved to a `canCreate` prop so the page and the component agree, and the component still falls back to its own context.

### 2. Supplier creation in Purchase Bill (D-05)

This did not exist at all. Because a purchase cannot be recorded without a supplier, and the bill was not persisted, a first-time user was hard-blocked with no way forward that didn't lose the work — which is what made this a P1 rather than a feature request.

- `NewSupplierSheet` posts `roles: ['supplier']`, `balance_type: 'payable'`, name-only required, to the same `/contacts` endpoint.
- The combobox now has a create affordance, prefilled from whatever was typed, and an explicit "No suppliers found" state.
- The supplier list is lifted into state so the created record is selectable immediately.
- **Purchase Bill now persists its cart** to `sessionStorage` (cart, supplier, discount, amount, method, date) and clears it on success — the same pattern POS already used. This is the fix that makes leaving the screen survivable at all.

### 3. Product creation in both screens (D-06)

Neither screen had any product-create UI, and `SearchBar` rendered nothing at all on zero results — precisely when you want to create one.

- `SearchBar` takes an optional `onCreateProduct` and renders a "Create “…”" row when the query matches nothing.
- `QuickProductSheet` is one shared component: name required, price field labelled per screen ("Selling price" vs "Purchase cost"), stock never touched.
- Server side: `sku` is now optional and derived via the existing `ProductService::generateSku()` when omitted, `base_unit_id` still required, and the 201 payload was extended to include `barcode`, `category_id`, `default_purchase_cost`, and per-unit `unit_id`/`quantity` — the previous payload was missing what both normalizers need (`defaultSU.quantity` would have been `undefined`).
- Both pages hold created products in state and add the new product straight to the cart.

### 4. Keyboard (D-17, partial)

While in `SearchBar`: `Ctrl/Cmd+Enter` is ignored, so the same keystroke no longer both adds a line *and* opens the confirm dialog. The full shortcut layer is still Milestone 4.

---

## Tests

**New backend — `tests/Feature/Products/InlineProductCreationTest.php` (7):** name-only create with a generated SKU; stock never moves; the response carries everything a cart needs including `unit_id`; product and contact validation failures answer **422 JSON** (the regression test for the bootstrap fix); salesman is refused (403); typed selling price is persisted.

**Rewritten — `tests/e2e/pos-checkout.spec.ts`:** now selects results by role, so the tests can actually run; adds a blank-amount case.

**Results:**

| Suite | Result |
| --- | --- |
| Full backend suite | 773 passed, 5 failed |
| Authorization / capability / permission filter | 68 passed |
| `npm test` | 16 passed |
| `tsc --noEmit` | clean |
| `npm run build` | built |

The 5 failures remain the pre-existing baseline (branding ×2, example route, profile account deletion, sale cascade), unchanged from before Milestone 1.

---

## Deliberately not done

- **The e2e specs were not executed.** Playwright targets `127.0.0.1:8000`, the dev database, and these tests record real sales. I fixed the selectors so they are no longer self-skipping, but running them needs a dedicated test server. This is the one claim in this milestone I cannot back with a run.
- Quick-create product uses base unit `piece` only. Choosing a unit mid-sale belongs with the adaptive selector in Milestone 3; a count product is the safe default and the full form is still available.
- Supplier sheet is person-only (`type: 'person'`). Company suppliers would need the organization fields.
- No duplicate-name detection on inline create — two "Ali" customers are allowed, as they were before.

## Risk notes

- `sessionStorage` persistence means an unresolved bill resurfaces on the same tab. That is intended (it is the point), but it also means a bill the operator abandoned deliberately reopens until they clear it. The Clear button now clears the persisted copy too.
- Dropping the group-level `view` gate is a real change in route structure. It does **not** widen access — every route still requires its own action permission — but it removes one layer, so the 68 authorization tests were re-run to confirm nothing slipped.
- `products.create` is now the gate for creating. Any custom membership that was granted `products.edit` but not `products.create` would lose create access. No seeded role is in that position; worth a check against real company overrides before deploying.
