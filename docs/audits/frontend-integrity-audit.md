# Invenos — Frontend Integrity Audit

**Status:** Audit plus targeted frontend integration fixes  
**Date:** 2026-11-17  
**Branch:** `variation/clothing-erp`  
**Scope:** Frontend alignment with organization/company architecture, product management, company availability, company pricing, POS checkout, authorization, and responsive workflow quality.

---

## A. Executive Summary

The frontend is substantially aligned with the current multi-company backend, but the audit found several real integration breaks rather than cosmetic issues.

The most important were:

- The product unit autocomplete endpoint was not routed, and Relationship payloads contained null packaging IDs.
- Product editing did not restore the existing unit/packaging graph, so saving could drop packaging and custom selling units.
- Product editing did not initialize the description, causing silent description loss.
- Packaging-derived selling-unit prices were duplicated on create or ignored on update.
- The POS treated an explicit zero payment as a full payment.
- Company price and product availability mutation errors were silent.
- A fresh frontend build exposed missing routed auth pages (`ForgotPassword`, `ResetPassword`, `ConfirmPassword`) that had been masked by a stale Vite manifest.

Those defects are fixed. Product composition remains a missing backend capability, not a frontend-only gap. Receipt generation and several operational integrity items from the POS audit remain outside this frontend phase.

**Overall frontend integration assessment:** materially improved for product management, company pricing, availability, POS pricing, checkout idempotency, and auth. Not yet fully complete because product composition and several backend-dependent workflows are absent.

---

## B. Git Working Tree Assessment

### Initial state

- Branch: `variation/clothing-erp`
- No staged changes.
- The working tree already contained a large set of modified, deleted, and untracked files from the prior M1–M4, pricing, POS, and navigation work.
- Recent commits inspected:
  - `d0ff43e feat: complete multi-company isolation and company settings`
  - `50be1bd chore: stop tracking local tool state, dumps, and reference binaries`
  - `9b5cde2 feat: backup/restore module and multi-company foundation audit`

### Safety

No destructive Git operation was performed:

- No reset.
- No checkout/restore.
- No clean.
- No branch switch.
- No commit.
- No rebase or merge.

Existing uncommitted work was preserved. Files modified during this audit are additive fixes to the existing working tree.

---

## C. Backend-to-Frontend Traceability Matrix

| Capability | Backend implemented | API/controller updated | Frontend updated | User can use it | Status |
|---|---|---|---|---|---|
| Organization context | Yes | Yes | Yes | Yes | Fully integrated |
| Company switching | Yes | Yes | Yes | Yes | Fully integrated |
| Company product availability | Yes | Yes | Yes | Yes | Fully integrated |
| Company-specific pricing | Yes | Yes | Yes | Yes | Fully integrated |
| Organization default pricing | Yes | Yes | Yes | Yes | Fully integrated |
| Product composition | No | No | Type/config remnants only | No | Missing backend + frontend |
| Purchase unit configuration | Yes | Yes | Partial | Partially | Partially integrated |
| Stock unit configuration | Yes | Yes | Yes | Yes | Fully integrated |
| Selling units | Yes | Yes | Yes | Yes | Fully integrated after unit-editor fix |
| Unit conversion | Yes | Partial | Yes | Yes | Partially integrated |
| POS pricing | Yes | Yes | Yes | Yes | Fully integrated |
| Inventory | Yes | Yes | Yes | Yes | Fully integrated |
| Product selection | Yes | Yes | Yes | Yes | Fully integrated |
| Authorization | Yes | Yes | Yes | Yes | Fully integrated |
| Checkout idempotency | Yes | Yes | Yes | Yes | Fully integrated |
| Product unit lookup | Yes, now routed | Yes | Yes | Yes | Fixed |
| Category creation | No dedicated endpoint | No | UI advertises create | No | Outdated frontend affordance |
| Receipt recovery | Backend sale exists | Redirect only | Receipt uses client-generated IDs | No reliable receipt | Remaining gap |
| Cash register sessions | No | No | No | No | Missing capability |

---

## D. Findings

### Critical

#### F-01 — Product unit relationship editor was disconnected from the backend

**Affected:** Product create/edit unit configuration.  
**Files:** `resources/js/components/unit/UnitRelationEditor.tsx`, `resources/js/lib/unit-relation-transformer.ts`, `resources/js/Pages/inventory/components/ProductForm.tsx`, `routes/web.php`, `app/Http/Controllers/ProductController.php`.

**Actual behavior:** The editor called `GET /inventory/product-units`, but no route existed. The transformer emitted `container_unit_id: null` and `contains_unit_id: null`; the backend requires real `product_units` IDs. Relationship products could not be saved reliably.

**Impact:** Users could configure units visually but the product save failed or silently lost packaging.

**Fixed:** Added an authenticated product-unit lookup endpoint, returned real `{id, name}` records, built a name→ID map in the product form, and passed real IDs into packaging and selling-unit payloads.

**Regression coverage:** `tests/Feature/Products/ProductUnitConfigurationTest.php`.

#### F-02 — Product edit could wipe description, packaging, and custom selling units

**Affected:** Product edit workflow.  
**Files:** `resources/js/Pages/inventory/components/ProductForm.tsx`.

**Actual behavior:** Description was initialized to `''` instead of `product.description`. The relationship editor started empty even when the product had packaging. The payload rebuild could send an empty packaging list and only one selling unit.

**Impact:** Saving an edited product could erase description, packaging relationships, and custom selling units.

**Fixed:** Description now initializes from the product. Existing packaging is reconstructed from saved rows and product units. If relationship data is not available before a save, packaging/selling-unit fields are omitted rather than sent as empty. Existing custom selling units are preserved when no packaging graph exists.

#### F-03 — Packaging-derived selling-unit prices were duplicated or ignored

**Affected:** Product create/edit with packaging units.  
**Files:** `app/Domains/Products/Services/ProductService.php`, `resources/js/lib/unit-relation-transformer.ts`.

**Actual behavior:** Create derived units and then created explicit selling units again, producing duplicates. Update re-derived packaging but ignored the submitted selling-unit prices because the derivation engine intentionally owns those units.

**Impact:** Duplicate selling units, wrong prices, and confusing POS selling-unit selection.

**Fixed:** `ProductService` now syncs submitted business prices/barcodes/SKUs onto the derived units by `product_unit_id` (falling back to name) instead of creating duplicates. The derivation engine remains the owner of unit names, quantities, and packaging membership.

**Regression coverage:** `ProductUnitConfigurationTest` verifies create, update, price persistence, and unit count.

#### F-04 — Product composition is not implemented in the actual backend

**Affected:** Product type / manufactured products.  
**Files:** `resources/js/lib/product-types.ts`, `resources/js/types/index.ts`, `ProductForm.tsx`.

**Actual behavior:** The frontend has `ProductType = 'simple' | 'composite'` and an unused composite configuration, but there is no composition migration, model, service, controller, route, or form. `ProductForm` hardcodes `product_type: 'simple'`.

**Impact:** A user cannot create or edit manufactured/composite products. The type/config is stale and misleading.

**Status:** Not fixed. This requires a backend composition feature; implementing a frontend-only UI would create false capability.

---

### High

#### F-05 — POS explicit zero payment was treated as full payment

**Affected:** Checkout payment entry.  
**Files:** `resources/js/Pages/pos/SaleBill.tsx`, `resources/js/features/transactions/dialogs/ConfirmDialog.tsx`.

**Actual behavior:** `parseFloat(amountPaid) || grandTotal` converted the explicit quick-pay `'0'` into the full grand total. The sale was submitted as paid with a full initial payment.

**Impact:** Cashier cannot create a fully unpaid sale from the desktop POS using “None”.

**Fixed:** Empty amount continues to mean the existing full-payment default; an explicit `'0'` now remains zero. The confirmation dialog uses the same rule.

#### F-06 — Company price and product availability errors were silent

**Affected:** Company pricing card, product availability dialog.  
**Files:** `resources/js/Pages/inventory/components/CompanySellingPrices.tsx`, `resources/js/Pages/inventory/ProductDetails.tsx`.

**Actual behavior:** Server validation/authorization errors had no explicit toast feedback.

**Impact:** Users could not tell whether a price/availability change failed.

**Fixed:** Added success and error toasts for save, restore default, activate, and deactivate.

#### F-07 — Idempotency conflicts were not Inertia-actionable

**Affected:** POS repeated checkout with changed payload.  
**Files:** `app/Http/Controllers/SaleController.php`.

**Actual behavior:** The conflict returned JSON `409`; an Inertia POS request did not receive an inline validation error.

**Fixed:** Inertia requests now receive a back-redirect with a `checkout` validation error; non-Inertia callers still receive HTTP `409`. The existing POS `onError` path displays the message.

#### F-08 — Frontend build exposed missing auth pages

**Affected:** Password reset/confirmation screens.  
**Files:** added `resources/js/Pages/Auth/ForgotPassword.tsx`, `ResetPassword.tsx`, `ConfirmPassword.tsx`.

**Actual behavior:** A clean Vite build produced no manifest entries for these routed Inertia components. The prior stale manifest masked the missing files; clean build/auth tests failed.

**Impact:** Password reset and confirmation could not render after a clean deployment.

**Fixed:** Added the three routed pages using the existing auth/card patterns. Auth tests now pass.

#### F-09 — Receipt uses client-generated identifiers

**Affected:** POS receipt dialog and “View Sale”.  
**Files:** `resources/js/Pages/pos/SaleBill.tsx`, `resources/js/features/pos/components/ReceiptDialog.tsx`.

**Actual behavior:** On success, the POS constructs `saleId: sale-${Date.now()}` and an invoice number using the current timestamp. The persisted sale has a different server-generated invoice number and ID. “View Sale” points at a nonexistent route ID.

**Impact:** Receipt/print confirmation can disagree with the authoritative sale.

**Status:** Not fixed. Requires a checkout response contract carrying the persisted sale payload or a post-redirect sale fetch.

---

### Medium

#### F-10 — Category “Create” affordance has no backend

**Files:** `ProductForm.tsx` / `CategorySelector`.

Typing a new category displays “Create …”, but the backend has no category-create endpoint and the save payload resolves category ID from the existing category list. The new name is not persisted; the product saves with `category_id = null`.

**Status:** Remaining. Either add a category management endpoint or remove/disable the create action.

#### F-11 — Discount > subtotal backend mismatch

The backend still accepts a sale-level discount larger than the computed subtotal and can persist a negative grand total. `computeGrandTotal` clamps the UI display at zero, which hides the pending backend mismatch.

**Status:** Partially mitigated. A frontend guard now blocks submitting a discount greater than the subtotal. The backend still requires its own validation in a later phase.

#### F-12 — Overpayment/change is not reconciled

The POS displays change when `amountPaid > grandTotal`, but the sale records the full submitted amount as `amount_paid` and cash ledger collection. No separate change/refund event is recorded.

**Status:** Remaining. This is part of the payment-integrity remediation, not a frontend-only fix.

#### F-13 — No frontend test framework or browser automation

`package.json` has no Vitest/Jest/Playwright/Cypress setup. UI behavior was verified through TypeScript build, source tracing, and backend integration tests only.

**Status:** Remaining. Browser-level workflows were not claimed as tested.

#### F-14 — Dead packaging preview/measurement endpoints

`ProductController::previewPackaging()` and `measurementOptions()` exist without routes. `PackagingLevelsBuilder` calls `/inventory/preview-packaging` and `/inventory/measurement-options`, but the component is not currently imported into a routed screen.

**Status:** Low operational impact today; remove the dead component/endpoints or route them in a future catalog milestone.

---

## E. Implemented Improvements

### Backend integration

- Added authenticated `GET /inventory/product-units` route.
- Changed the endpoint to return real `{id, name}` product units and support search.
- Updated `ProductService` to synchronize derived selling-unit prices/barcodes/SKUs instead of duplicating derived units.
- Added product unit configuration regression tests.

### Product form

- Restored description state from the existing product.
- Loaded product units and built a name→ID map.
- Restored saved packaging into the relationship editor.
- Converted relationship payloads to real packaging/selling-unit IDs.
- Preserved custom selling units on edit.
- Guarded against sending empty packaging when saved relationship data has not loaded.
- Corrected default selling-price selection.
- Added product-unit autocomplete support through the new route.

### Pricing and availability

- Added success/error toasts to company price save and reset.
- Added success/error toasts to company product activation/deactivation.

### POS

- Added frontend guard against discount greater than subtotal.
- Fixed explicit zero payment handling in submission and confirmation.
- Made idempotency conflict responses actionable through Inertia validation errors.
- Kept duplicate-submit protection and checkout key persistence from the idempotency phase.

### Authentication

- Restored routed Forgot Password, Reset Password, and Confirm Password pages.
- Rebuilt Vite assets so the manifest includes all auth pages.

---

## F. UX Simplification

- Product edit now displays the existing description instead of silently blanking it.
- Product unit configuration is reachable and persistent; users no longer fill a form that cannot save.
- Company price and availability changes now confirm success or explain failure.
- Explicit zero payment is now possible for credit sales.
- Checkout conflicts are shown as validation feedback rather than an opaque JSON response.
- Existing shadcn/ui card, dialog, button, and input patterns were reused; no visual redesign was introduced.

---

## G. Testing Results

### Executed

- `tests/Feature/Products/ProductUnitConfigurationTest.php`: **2 passed**
- `tests/Feature/Sales/CheckoutIdempotencyTest.php`: **5 passed**
- `tests/Feature/Auth/PasswordResetTest.php`: **4 passed**
- `tests/Feature/Auth/PasswordConfirmationTest.php`: **3 passed**
- Full suite: **415 passed, 13 failed**

### Existing failures

The 13 remaining failures are the known baseline:

- architecture domain subdirectories
- branding ×2
- dashboard inventory report shape
- database sale cascade
- example route redirect
- profile ×5
- reports inventory shape
- sales insufficient-stock expectation

No new failures remain from this task.

### Frontend build

`npm run build` completed successfully after the changes.

### Formatting

Pint passes for the new migration/tests. It reports pre-existing style issues in the modified legacy `ProductService`, `ProductController`, and `SaleController`; those files were not broadly reformatted to avoid unrelated churn.

---

## H. Backend Dependencies

Implemented backend capabilities still lacking complete frontend integration:

- **Product composition:** no backend implementation exists, so no frontend workflow was created.
- **Category creation:** no category-create endpoint exists, while the product form advertises it.
- **Receipt persistence/recovery:** checkout still redirects rather than returning a structured persisted-sale payload.
- **Cash register sessions:** no backend or frontend capability.
- **Payment overpayment/change reconciliation:** frontend display exists; backend financial handling does not.
- **Dead packaging preview/measurement endpoints:** controller methods exist without routes.

---

## I. Remaining Work

1. Decide whether to implement product composition backend plus the corresponding form.
2. Add or remove the category-create affordance; do not leave a false action.
3. Return a structured checkout result or fetch the persisted sale for the receipt.
4. Add frontend test infrastructure and browser-level POS/product workflows.
5. Continue the backend transaction-integrity phases from the POS audit (returns, payment reversal, cash sessions, cancellation).
6. Remove or route the dead packaging preview/measurement controller endpoints/component.

---

# Multi-user / Employee / Commission — Integrity Loop

Live progress record for the functional-integrity remediation pass over the
multi-user, employee-management, permissions, sales-attribution and commission
milestone.

## Current status

- Iteration: 3
- Phase: verified / discovery stable
- Backend suite: 532 passed, 9 pre-existing baseline failures
- Frontend build: passing (`tsc && vite build`)

## Defect register

| ID | Area | Severity | Observation | Root cause | Status |
| --- | --- | --- | --- | --- | --- |
| D1 | Roles | High | A user could change their own company role/status | `CompanyEmployeeController::update` had no self guard | Fixed + verified |
| D2 | Profile | High | No profile page; users could not change name/email/password | Profile routes and page were absent | Fixed + verified |
| D3 | Roles | High | Profile update could accept privileged fields | `User::$fillable` includes `role`/`active`; mitigated by validation | Fixed + verified |
| D4 | Password | High | Admins could not send an employee password reset | No endpoint/UI | Fixed + verified |
| D5 | Employees | Medium | Invitations could not be resent or revoked | No company-scoped actions | Fixed + verified |
| D6 | Employees | Medium | Employee list had no search/filters | UI only | Fixed + verified |
| D7 | Navigation | Medium | Commission screens scattered; no company Utilities | Sidebar/IA | Fixed + verified |
| D8 | Calculator | High | Date range could be inverted; no clear invalid state | Client lacked validation | Fixed + verified |
| D9 | Calculator | High | Sales could be previewed/saved without a rule | No explicit warning; backend already rejected save | Fixed + verified |
| D10 | Payout | Critical | Marking commission paid created no financial transaction | `markPaid` only changed status | Fixed + verified |
| D11 | Reports | High | Commission payouts were not in profit/report totals | Reports only summed Expense rows | Fixed + verified |
| D12 | Login | Medium | Platform admins landed in a company instead of the workspace | Routing order | Fixed + verified |
| D13 | Commission | High | Salesmen had no own-commission view | No route/page | Fixed + verified |
| D14 | Commission | High | `approval_required` setting had no effect | Save always created drafts | Fixed + verified |
| D15 | Commission | High | Commission could still be calculated when disabled | `enabled` setting was ignored | Fixed + verified |
| D16 | Commission | Medium | "Mark paid" was offered on drafts, then rejected | UI condition too broad | Fixed + verified |
| D17 | Commission | High | An adjustment could reference another company's sale | Only a global `exists` check | Fixed + verified |
| D18 | Commission | Medium | Void calculations could receive adjustments | No status guard | Fixed + verified |

## Verification evidence

- `tests/Feature/Auth/AccountSecurityTest.php` — profile page, self password change, wrong password, role cannot change via profile.
- `tests/Feature/Company/EmployeeManagementTest.php` — invite, role change, suspend, last-admin, cross-company 404, self-role guard, password reset, revoke.
- `tests/Feature/Company/EmployeeCapabilityTest.php` — overrides grant/revoke, unknown capability rejected.
- `tests/Feature/Sales/SalesAttributionTest.php` — server-derived salesman/cashier/creator, spoofing blocked, own vs all visibility.
- `tests/Feature/Commission/CommissionTest.php` — percentage/fixed/date-aware, overlap rejection, net of returns, duplicate prevention, lifecycle, paid immutability, no-rule rejection, payout creates exactly one transaction, own-commission isolation, company isolation, disabled commission, approval-disabled auto-approval, cross-company adjustment rejection, void adjustment rejection.
- `tests/Feature/Platform/PlatformAdminTest.php` — primary protection, add/remove admins, recovery command.
- `tests/Feature/Foundation/FoundationCompatibilityTest.php` — salesmen land in ERP, platform admins land in workspace.

## Known baseline failures (pre-existing, unrelated to this milestone)

- Architecture domain subdirectory check.
- Branding (2).
- Dashboard low-stock report shape.
- Database sale cascade.
- ExampleTest route.
- ProfileTest account deletion (User is soft-deleted by design; test expects hard delete).
- Reports inventory counts.
- Sales insufficient-stock expectation.

## Accounting limitations

The ledger is a single-entry cash ledger, not double-entry accounting. A commission
payout is recorded once as a `payout` financial transaction (idempotent via
`event_key = commission-payout:<id>`) and included once in cash flow, financial
overview and P&L. Commission earned/outstanding is derived from calculations, not
posted as a liability.

## Next actions

- No further critical/high defects found in two consecutive verification passes.
- Optional follow-ups outside this milestone: stale baseline tests (ProfileTest hard delete,
  Reports inventory shape, Branding, Dashboard low-stock key), and browser-level E2E
  coverage for the employee/commission flows.
