# POS Integrity and Frontend Completion

**Status:** Implemented  
**Date:** 2026-11-17  
**Branch:** `variation/clothing-erp`  
**Scope:** Receipt integrity, payment integrity, category management, browser test foundation, and regression verification.

---

## 1. Executive Summary

The November 17 Frontend Integrity Audit left three functional gaps and no browser-level test coverage:

- The POS receipt was built from frontend timestamps (`sale-${Date.now()}`, `${prefix}-${Date.now()}`), so it could disagree with the persisted sale.
- Tender, applied amount, and change were conflated. An overpayment was recorded as revenue and as a payment against the sale. Sale and purchase discounts were also accepted above the subtotal.
- The product form advertised a Create Category action but no category endpoint existed, and repeated clicks could create misleading UI state.
- Payment reversal recalculated balances on every call, so a repeated request adjusted the sale and the customer balance twice.

This phase fixes those defects and adds a Playwright browser test foundation. Product composition remains explicitly out of scope.

**What changed in one line each:**

| Area | Before | After |
| --- | --- | --- |
| Receipt | Frontend-generated IDs and totals | Persisted sale returned by the server |
| Tender | Counted as payment | Stored as `amount_tendered`, with `change_amount` |
| Applied amount | Equalled tender | `min(tender, grand_total)`, recorded in the ledger |
| Discount | Could exceed subtotal | Rejected server-side for sales and purchases |
| Status | Trusted from the request | Derived from persisted applied amounts |
| Reversal | Re-applied on repeat | Rejected with 422 after the first reversal |
| Category | No endpoint | Organization-scoped create + update, catalog permission |
| Browser tests | None | Playwright config + POS, payment, product/category specs |

---

## 2. Git Working Tree Assessment

- Branch verified as `variation/clothing-erp` (not assumed).
- No staged changes at start; existing uncommitted M1–M4 and frontend work was preserved.
- No `git reset`, `git clean`, branch switch, or automatic commit was used.
- `package.json` gained the `@playwright/test` dev dependency and two scripts.
- The environment sets `npm config omit=dev`, so a plain `npm install` prunes the TypeScript/Vite toolchain. Reinstall with `npm install --include=dev` when building after a dependency change.

---

## 3. Receipt Integrity

### Backend

`SaleController::store` accepts `with_sale=true`. When present it re-renders the POS page with `receiptSale`, the authoritative payload:

- `id`, `invoice_number`, `date`, `created_at`
- `payment_status`, `payment_method`
- `customer.id`, `customer.name`
- `subtotal`, `discount`, `grand_total`
- `amount_paid`, `amount_tendered`, `change_amount`, `outstanding_balance`
- items with product id, name, selling unit, quantity, unit price, discount percent, line total, category

The route `GET /sales/{id}/receipt` returns the same payload as JSON for recovery and the print fallback. Both read only persisted rows through `SaleService::get`, which stays company-scoped.

### Frontend

`SalesBill.tsx` no longer fabricates identifiers. The receipt builds from `page.props.receiptSale` via `receiptFromSale()`. If the response is missing the sale, the cashier sees an explicit error instead of an invented receipt.

Because Inertia does not preserve component state on a POST, a successful checkout remounts the POS page. The component therefore hydrates `showReceipt` and `receiptData` from the persisted `receiptSale` prop on mount, and skips restoring the session cart when that prop is present, so a finished cart cannot reappear behind the receipt.

`ReceiptDialog` now:

- Uses the persisted invoice number and sale id.
- Labels the amount as **Amount Applied** and shows **Change** separately.
- Prints by navigating to `/sales/{id}/print` rather than showing a prototype toast.
- Copies a real receipt summary instead of a placeholder message.

`View Sale` uses the persisted numeric id.

### Retry recovery

The existing `checkout_idempotency_key` behavior is untouched. A retry with the same key returns the original sale (`SaleService::replayCheckout`), and the same `receiptSale` payload is rendered, so the receipt shows the first persisted sale rather than creating a second one.

---

## 4. Payment Integrity

### Distinctions now represented

| Concept | Column | Meaning |
| --- | --- | --- |
| Sale grand total | `sales.grand_total` | Amount owed |
| Amount tendered | `sales.amount_tendered` | Cash handed over |
| Change returned | `sales.change_amount` | `max(0, tender - total)` |
| Amount applied | `sales.amount_paid` | `min(tender, total)` |
| Outstanding | `sales.outstanding_balance` | `max(0, total - applied)` |

The same columns were added to `purchase_bills`. They are nullable/defaulted, so existing rows remain valid.

### Behavior

- An explicit `0` tender stays zero and produces `unpaid`.
- An empty input keeps the documented POS default (full payment).
- Overpayment returns change and never inflates revenue or customer settlement.
- Partial payments persist their applied amount and leave the correct outstanding balance.
- `payment_status` is derived from persisted amounts, not trusted from the request.
- The ledger records only the applied amount, so the cash report and party balance agree with the sale.

### Validation

- Sale and purchase discounts are rejected when negative or greater than the subtotal.
- Grand total is floored at zero, so no negative totals can be persisted.
- Invalid or negative tender amounts are rejected server-side.
- Client-submitted totals remain ignored; the server recomputes line and sale totals.

### Reversal safety

`PaymentController::destroy` now:

- Locks the transaction row.
- Rejects a second reversal with HTTP 422.
- Adjusts the linked sale or purchase bill from the applied transaction amount.
- Reverses the party balance and writes one compensating ledger row through the existing `CashLedgerService::reverse`, which already deduplicates its reversal key.

`PaymentService::recordCustomerPayment` / `recordSupplierPayment` already rejected overpayment; that behavior is preserved and now covered by tests.

---

## 5. Category Management

`Category` is organization-owned (`product_categories.organization_id`), so the endpoint follows that scope rather than inventing a new ownership model.

`CategoryController`:

- `GET /categories` — list categories.
- `POST /categories` — create, validated and unique per organization.
- `PUT /categories/{id}` — update, guarded by `CompanyGuard::category`.

Routes are behind `auth` plus `can:catalog.manage`, matching the existing catalog permission used for organization catalog administration and product management.

`ProductForm`:

- Creates the category inline from the selector.
- Persists through `POST /categories` before the product is saved.
- Adds the returned category to local options and selects it.
- Disables the create button while the request is in flight.
- Shows the validation message when the name duplicates.

The Create action is only rendered when the user has `canManageCatalog`, so it no longer advertises a capability the user lacks.

---

## 6. Frontend E2E Infrastructure

- Runner: `@playwright/test` (already listed in the lockfile ecosystem, single framework, no duplication).
- Config: `playwright.config.ts`, chromium project, `E2E_BASE_URL` override, traces and screenshots on failure, HTML report at `storage/playwright-report`.
- Helpers: `tests/e2e/support/auth.ts` logs in with `E2E_LOGIN` / `E2E_PASSWORD` and fails if the app redirects back to `/login`.
- Scripts: `npm run test:e2e`, `npm run test:e2e:report`.
- The config deliberately does not boot Laravel. Start the app against a dedicated test database so a browser run can never touch the developer's normal database.

```bash
# terminal 1 — dedicated test database
php artisan migrate:fresh --seed --database=test   # or your project's test DB name
php artisan serve --port=8000

# terminal 2
E2E_BASE_URL=http://127.0.0.1:8000 npm run test:e2e
```

Environment variables: `E2E_BASE_URL`, `E2E_LOGIN`, `E2E_PASSWORD`. No credentials are committed.

---

## 7. Browser Test Scenarios

| Spec | Scenario |
| --- | --- |
| `pos-checkout.spec.ts` | Receipt shows persisted invoice number and no timestamp-shaped id |
| `pos-checkout.spec.ts` | Overpayment displays change and a settled sale |
| `pos-checkout.spec.ts` | Explicit zero payment shows an outstanding balance |
| `payment.spec.ts` | Partial payment leaves the outstanding balance |
| `payment.spec.ts` | Oversized discount is rejected by the server |
| `product-category.spec.ts` | Category created from the product form persists |
| `product-category.spec.ts` | Product edit exposes the description field |

Specs skip themselves when the seeded database has no sellable product, so a clean CI database fails loudly only on real defects. Each scenario asserts a user-visible financial outcome, not merely that a button exists.

A selector `data-testid="pos-payment-amount"` was added to `PaymentPanel` so payment tests do not depend on layout.

Tests that could not be automated end to end are noted in section 13.

---

## 8. UX Improvements

- Receipt distinguishes Applied, Change, and Outstanding instead of a single ambiguous "Amount Paid".
- Print and Share are real actions.
- Category creation reports success and failure, and cannot double-submit.
- The product form reloads categories from the server response so a created category is immediately selectable.
- Invalid discounts are reported from the server, keeping the frontend preview and backend calculation aligned.

No visual redesign was performed.

---

## 9. Database Changes

`database/migrations/2026_11_17_000001_add_tender_and_change_to_sales_and_purchases.php`:

```
sales.amount_tendered   DECIMAL(12,2) NULL   -- after amount_paid
sales.change_amount     DECIMAL(12,2) NOT NULL DEFAULT 0
purchase_bills.amount_tendered  DECIMAL(12,2) NULL
purchase_bills.change_amount    DECIMAL(12,2) NOT NULL DEFAULT 0
```

`down()` drops both pairs. No existing column changed type or meaning.

---

## 10. API Contract Changes

| Endpoint | Change |
| --- | --- |
| `POST /sales` | Accepts `amount_tendered`, `with_sale`. With `with_sale` it re-renders the POS page with `receiptSale` instead of redirecting. |
| `GET /sales/{id}/receipt` | New. Returns the persisted receipt payload. |
| `GET /categories` | New. Returns `{ data: [...] }`. |
| `POST /categories` | New. Returns `201 { data: {...} }`. |
| `PUT /categories/{id}` | New. Returns `{ data: {...} }`. |

`amount_paid` on `POST /sales` is still accepted and is treated as the tender for backward compatibility. New callers should send `amount_tendered`.

---

## 11. Actual Test Results

New focused suites:

```
CheckoutReceiptTest ................. 2 passed
CategoryManagementTest .............. 4 passed
PaymentIntegrityTest ................ 5 passed
PaymentsTest (existing) ............. 5 passed
CheckoutIdempotencyTest (existing) .. 5 passed
Products suite ...................... 25 passed
```

Frontend:

```
npm run build (tsc + vite) .......... passed
npx playwright test --list .......... 7 tests in 3 files
```

Browser run against a live dev server:

```
product-category.spec.ts
  ✓ creating a category from the product form persists ......... passed
  - product edit keeps its description and category ........... skipped (no seeded product)

pos-checkout.spec.ts / payment.spec.ts ....................... did not run
```

The POS specs hit HTTP 500 on the local database with:

```
Base table or view not found: 1146 Table 'invenos_snapshot.company_products' doesn't exist
```

That table comes from `2026_11_10_000001_create_company_products_table`, which is still listed as **Pending** in `php artisan migrate:status` on the local `invenos_snapshot` database. The POS page cannot boot until the branch's existing pending migrations are applied. This is a local database state issue, not a defect in this phase, and the dev database was deliberately left untouched. Apply `php artisan migrate` (or run the browser suite against a dedicated migrated database) to execute the POS specs.

The category spec proves the harness, login helper, and category flow work end to end in a real browser.

Full backend suite, final run:

```
Tests:    13 failed, 426 passed (2338 assertions)
Duration: 213.62s
```

---

## 12. Full Suite Comparison

The previous audit's historical baseline was **415 passed / 13 failed**. The final run here is **426 passed / 13 failed**; the 11 extra passing tests are the new receipt, payment, and category suites. The failing set is identical to the documented baseline:

- `ArchitectureTest > domain directories have subdirectories`
- `BrandingTest > http update endpoint`
- `BrandingTest > branding requires name`
- `DashboardTest > dashboard inventory report has low stock`
- `Database\SalesTest > sale cascade deletes items`
- `ExampleTest > the application returns a successful response`
- `ProfileTest` (5 cases)
- `ReportsTest > inventory report counts`
- `SalesTest > insufficient stock rejected`

No new failure remains. An intermediate run produced 27 failures because the `CreateSaleData` constructor reordered `amountPaid`; that regression was caught, the original parameter order was restored, and `amountTendered` was added as an optional trailing argument so every existing caller is unaffected.

---

## 13. Remaining Limitations

- **Product composition** is intentionally not implemented: no manufactured/composite product backend, bill of materials, component consumption, or manufacturing inventory movements. Remnants in the UI are deferred work, not a partial feature. Do not present them as functional.
- **Cash register sessions** are out of scope.
- **Receipt PDF/print layout** was not redesigned; only the data source was corrected.
- **Browser tests require a running server and seeded database.** The category spec was verified in a browser; the POS and payment specs could not run locally because `invenos_snapshot` still lacks the branch's pending `company_products` migration. They are not wired into a CI pipeline in this phase.
- **POS checkout is covered mainly at the HTTP layer.** `CheckoutReceiptTest` and `PaymentIntegrityTest` assert the persisted sale, change, discount rejection, and idempotent replay directly; the browser specs additionally cover the rendered receipt when a seeded product exists.
- **`PaymentService` still lacks `CompanyScope` calls in its query helpers.** `FinancialTransaction`, `Sale`, and `PurchaseBill` model scopes cover reads, and the existing M4 tests pass, but the service itself relies on model scoping rather than explicit company filtering.
- **Supplier overpayment** currently returns change rather than being rejected. This mirrors the sale behavior chosen in this phase. If a business rule forbids paying a supplier more than the bill, reject it in `PurchaseService` before the ledger write.

---

## 14. Deployment Instructions

1. `npm install --include=dev` (the environment defaults to `omit=dev`).
2. `php artisan migrate` — applies the tender/change columns.
3. `npm run build`.
4. Optional: `npx playwright install chromium` and run `npm run test:e2e` against a test database.

No data backfill is required. Existing rows keep `amount_tendered = NULL`, which the receipt payload reads as `amount_paid`.

---

## 15. Files Changed

Backend:

- `app/Domains/Sales/Services/SaleService.php`
- `app/Domains/Sales/DTOs/CreateSaleData.php`
- `app/Domains/Purchasing/Services/PurchaseService.php`
- `app/Http/Controllers/SaleController.php`
- `app/Http/Controllers/CategoryController.php` (new)
- `app/Http/Controllers/PaymentController.php`
- `app/Http/Requests/Sales/CreateSaleRequest.php`
- `app/Models/Sale.php`
- `app/Models/PurchaseBill.php`
- `database/migrations/2026_11_17_000001_add_tender_and_change_to_sales_and_purchases.php` (new)
- `routes/web.php`

Frontend:

- `resources/js/Pages/pos/SaleBill.tsx`
- `resources/js/features/pos/components/ReceiptDialog.tsx`
- `resources/js/Pages/inventory/components/ProductForm.tsx`
- `resources/js/features/transactions/payment/PaymentPanel.tsx`

Tests and tooling:

- `tests/Feature/Sales/CheckoutReceiptTest.php` (new)
- `tests/Feature/Payments/PaymentIntegrityTest.php` (new)
- `tests/Feature/Products/CategoryManagementTest.php` (new)
- `playwright.config.ts` (new)
- `tests/e2e/support/auth.ts` (new)
- `tests/e2e/pos-checkout.spec.ts` (new)
- `tests/e2e/payment.spec.ts` (new)
- `tests/e2e/product-category.spec.ts` (new)
- `package.json`
