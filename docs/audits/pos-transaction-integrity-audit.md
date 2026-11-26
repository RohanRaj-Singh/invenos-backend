# Invenos — POS Transaction Integrity Audit

**Status:** Read-only audit  
**Date:** 2026-11-10  
**Scope:** Checkout, sale creation, stock deduction, payments, cash handling, discounts, receipts, cancellation, returns, purchases, inventory adjustments, concurrency, retries, and reconciliation.  
**Evidence:** Current working tree, routes, controllers, services, migrations, React POS components, and existing tests.  
**Baseline observed:** Full suite `408 passed, 13 failed`; the 13 failures match the known pre-existing baseline.  
**Code changes in this audit:** None.

---

## A. Executive Summary

**Overall rating: Not production-ready for financial/transactional trust without additional controls.**

The normal-path sale transaction is reasonably structured:

- Sale creation, item creation, inventory deduction, and ledger writes run inside `DB::transaction`.
- Product rows are locked in the sale path and inventory path.
- Company stock is company-scoped.
- Sale pricing is now resolved server-side.
- Returns are separate documents with lifecycle state.
- Cash ledger writes use event keys for some duplicate protection.

However, the audit found material integrity gaps in areas that directly affect cash and stock:

1. Return requests trust client-supplied refund amounts, base quantities, and line values.
2. Pending returns can be over-returned because validation counts only completed returns.
3. Checkout has no idempotency protection and the frontend does not disable the submit action, so duplicate submissions can create duplicate sales.
4. Payment status and paid amount are accepted from the client without server-side reconciliation to the sale total.
5. Payment reversal is repeatable and can adjust the sale/customer again after the original payment row is already reversed.
6. Receipt success data is generated on the client rather than from the created sale.
7. The cash drawer/register-session capability is absent.
8. Inventory valuation uses selling prices instead of inventory cost.

The system should be considered **operationally usable only with trained, trusted cashiers and a controlled single-terminal workflow** until the critical and high findings are addressed.

---

## B. Existing Architecture

### Sale lifecycle

`SaleController@store` receives `CreateSaleRequest`, builds `CreateSaleData`, and calls `SaleService::create`.

`SaleService::create`:

- resolves the customer,
- resolves company context,
- locks each product with `Product::withArchived()->lockForUpdate()`,
- resolves company availability,
- resolves the selling unit and effective company price,
- validates client price / manual override permission,
- calculates line discounts and totals server-side,
- creates `Sale`,
- creates `SaleItem` snapshots,
- calls `InventoryService::recordSale`,
- updates party balances and cash ledger rows.

The DB writes are wrapped in one `DB::transaction`. There is no external payment gateway call or other non-DB side effect inside the transaction.

### Inventory deduction

`InventoryService::recordSale` delegates to `applyMovement`, which:

- locks the product row again with `Product::lockForUpdate()`,
- hydrates the active company's stock row,
- checks negative-stock policy,
- updates the product compatibility mirror,
- creates an `InventoryTransaction`.

The company product-stock row is the operational stock source; the product scalar is a compatibility mirror.

### Payment recording

There are two payment paths:

- **Initial payment at checkout:** `SaleService` records `amount_paid` on the sale and writes a collection to `CashLedgerService`.
- **Later customer/supplier payment:** `PaymentService::recordCustomerPayment` / `recordSupplierPayment` locks the sale or bill, validates overpayment, updates `amount_paid` / `outstanding_balance` / `payment_status`, updates `PartyBalance`, and writes a cash ledger row.

Payment methods are stored in `financial_transactions.method` with a database enum, but the sale itself does not store the method.

### Returns

Canonical returns use `ReturnWorkflowController` and `ReturnService`:

- pending return → completed → reversed, or pending → cancelled.
- `completeReturn` is transactional and locks the return row.
- stock restoration uses `InventoryService`.
- refunds use `CashLedgerService`.
- party balance is adjusted.
- original sale/purchase `return_total` / `return_status` is updated.

Legacy `SaleReturnService` and `PurchaseReturnService` also exist. Their create methods bypass `InventoryService` and write product stock directly. Their create routes are not currently registered, but tests still exercise them.

### Cancellation

Sale cancellation is implemented as a soft-delete lifecycle action via `SaleController@destroy` → `RecordLifecycleService::delete` → `SalePolicy`.

The route requires company `sales.delete`, but `SaleController@destroy` also calls `authorize('lifecycle.delete-sales')`, which is platform-only. In practice, company roles cannot complete sale cancellation.

`SalePolicy::executeDelete` restores inventory, adjusts the customer balance, reverses linked cash rows, and removes the invoice memo. It does not change sale status because the sale is soft-deleted.

### Cash management

There is no cash register / drawer / cashier session architecture. There is only the company-scoped cash ledger. No opening balance, closing balance, expected cash, over/short, session ownership, or session lock exists.

### Reconciliation

Sales reports use `sales.grand_total` and `sales.amount_paid`; returns are separate `returns` rows and cash refunds are separate `financial_transactions`. COGS reports use `sale_items.cost_price`.

---

## C. Transaction Integrity Matrix

| Workflow | Atomic | Concurrency Safe | Idempotent | Financially Safe | Status |
|---|---|---|---|---|---|
| Sale creation | Yes, `SaleService` DB transaction | Conditional — product row lock; negative stock policy can allow oversell | No request idempotency | Partial — price authoritative, payment/discount validation gaps | Partially protected |
| Stock deduction | Yes, inside sale transaction | Conditional — product lock serializes; `bypass_stock_check` / negative-stock setting can allow negative stock | No duplicate checkout protection | Stock quantity is protected by service; idempotency is not | Partially protected |
| Payment recording | Yes, `PaymentService` transaction | Yes for sale row; but duplicate event-key behavior can desynchronize sale/ledger | Partial — cash event key only | Partial | Partially protected |
| Sale return | Yes, `completeReturn` transaction | Partial — return row lock, but pending-return over-return race | Completion is status/effects guarded | No — client refund/quantity values are trusted | Unsafe |
| Purchase creation | Yes, `PurchaseService` transaction | Yes — supplier/product locks | No | Partial — client payment status/amount not cross-validated | Partially protected |
| Purchase return | Yes, canonical return transaction | Same pending-return issue as sale return | Completion guarded | No — same client-value issue | Unsafe |
| Inventory adjustment | No explicit transaction around adjustment request | Product lock inside movement | No | Partial — stock write and movement are separate commits at request boundary | Partially protected |
| Sale cancellation | Yes, lifecycle DB transaction | Weak — lock is not applied to the loaded model | Soft-delete/route repeat guard only | Partial — reversal is compensating but concurrent double execution is possible | Partially protected |

---

## D. Findings

### Critical

#### C-01 — Returns trust client-supplied refund values and base quantities

**Workflow:** Sale return, purchase return.  
**Code path:** `ReturnWorkflowController::store` → `ReturnService::validate` → `createReturn` → `completeReturn` → `applyStock` / ledger refund.  
**Evidence:** `app/Domains/Returns/Services/ReturnService.php` (`validate`, `applyStock`, `completeReturn`); `app/Http/Controllers/ReturnWorkflowController.php`; `app/Domains/Returns/DTOs/ReturnItemData.php`.

`ReturnWorkflowController` accepts `grand_total`, `refund_amount`, `base_quantity`, `unit_price`, and `total` from the request. `ReturnService::validate` checks:

- the product matches the original line,
- `quantity` against the original packaging quantity,
- `quantity > 0`,
- `base_quantity > 0`,
- `unit_price >= 0`,
- refund between 0 and the client-supplied grand total.

It does not verify that the return line's `base_quantity` matches the original sale line's base quantity, that `unit_price` / `total` match the original snapshot, or that `grand_total` is equal to the sum of valid returned lines.

`completeReturn` then uses the client `base_quantity` to restore stock and the client `refund_amount` to write the cash refund.

**Failure scenario:** A request returns one package (`quantity = 1`) but supplies `base_quantity = 10000`, or supplies a `grand_total` / `refund_amount` far above the original sale value. The return can restore excessive stock and record an arbitrary refund.

**Impact:** Direct inventory inflation and cash loss.

**Recommended remediation:** Resolve original sale/purchase item values server-side. Derive base quantity from the original item/selling unit. Compute return line totals and refund total server-side. Reject any client values that do not match the historical snapshot.

**Regression tests required:** Tampered base quantity, tampered unit price, tampered total, refund above original, return of a different selling unit.

---

#### C-02 — Pending returns can over-return because only completed returns are counted

**Workflow:** Sale return / purchase return.  
**Code path:** `ReturnService::validate` → `ReturnModel::returnedQuantityForItem`.  
**Evidence:** `ReturnService.php:104-120`; `app/Models/ReturnModel.php:127-134`.

`returnedQuantityForItem` sums only returns with `status = 'completed'`. A second pending return can therefore be created while the first is pending. No revalidation occurs during `completeReturn`.

**Failure scenario:** Sale has 5 units. Two pending returns of 5 units are created. Both pass validation because neither is completed yet. Both are completed, restoring 10 units and issuing two refunds.

**Impact:** Stock over-restoration and duplicate refunds.

**Recommended remediation:** Reserve return quantity at pending creation, or lock/serialize return creation against completed and pending returns. Revalidate against all non-cancelled returns at completion.

**Regression tests required:** Two pending returns against one line; complete both; concurrent create/complete attempts.

---

#### C-03 — Duplicate checkout is not idempotent and the submit action is not locked

**Workflow:** Checkout / sale creation.  
**Code path:** `resources/js/Pages/pos/SaleBill.tsx` (`doSubmitSale`) → `POST /sales` → `SaleController@store` → `SaleService::create`.  
**Evidence:** `SaleBill.tsx` checkout submission; `ConfirmDialog.tsx` confirmation button; `CreateSaleRequest::prepareForValidation`; `SaleService::create`; `sales` unique index `(company_id, invoice_number)`.

The checkout request has no idempotency key or request identifier. The server generates a new random invoice number when the client does not supply one. The confirmation dialog closes and calls `onConfirm()` without a processing state, and the sale submission has no in-flight guard. Two clicks/retries can produce two valid sales with different invoice numbers, each deducting stock and each recording payment.

The unique invoice index only prevents the same invoice number twice; it does not protect against two separate generated invoices.

**Failure scenario:** Double-click, browser retry, or network resubmission creates two sales. Stock is deducted twice, cash is recorded twice, and two receipts exist.

**Impact:** Duplicate financial and inventory transactions.

**Recommended remediation:** Add a client-generated idempotency key / checkout token sent with the request, unique per company. Disable checkout while in flight. Persist the idempotency key with a unique constraint and return the existing sale for a retry.

**Regression tests required:** Two identical POSTs with the same idempotency key; two rapid submissions from the POS; uncertain-response retry.

---

#### C-04 — Initial payment amount and status are not reconciled server-side

**Workflow:** Checkout / payment.  
**Code path:** `CreateSaleRequest` → `CreateSaleData` → `SaleService::create`; `SaleBill.tsx` `doSubmitSale`.  
**Evidence:** `CreateSaleRequest.php:40-42`; `SaleService.php` sale creation; `SaleBill.tsx` `paid = parseFloat(amountPaid) || grandTotal`.

The request allows `amount_paid` and `payment_status` independently. `SaleService` writes the submitted values without validating:

- `payment_status = paid` requires `amount_paid >= grand_total`,
- `payment_status = partial` requires `0 < amount_paid < grand_total`,
- `payment_status = unpaid` requires `amount_paid = 0`,
- `amount_paid <= grand_total`,
- cash ledger collection equals the paid amount.

The POS also uses `parseFloat(amountPaid) || grandTotal`, so an explicit `'0'` (the “None” quick-pay action) becomes a full payment. Overpayments are accepted and recorded in the ledger while the UI displays change.

**Failure scenario:** A sale can be stored as `paid` with `amount_paid = 0`, or with `amount_paid` greater than the total. The cash ledger and sale status can disagree.

**Impact:** Incorrect receivables, cash reports, and payment status.

**Recommended remediation:** Derive status from server-side totals. Reject or explicitly model overpayment/change. Treat an omitted amount separately from an explicit zero. Reconcile the recorded cash row to the computed paid amount.

**Regression tests required:** paid with zero, partial with full amount, unpaid with nonzero, overpayment, explicit zero quick-pay.

---

### High

#### H-01 — Payment reversal can be applied repeatedly

**Workflow:** Payment correction/reversal.  
**Code path:** `PaymentController@destroy` → `PaymentService`/`CashLedgerService::reverse`.  
**Evidence:** `PaymentController.php:131-178`; `CashLedgerService.php:63-98`.

`PaymentController@destroy` checks `lifecycle.permanent-delete` (platform-only), then:

1. locks the financial transaction,
2. reduces linked sale/bill `amount_paid`,
3. adjusts party balance,
4. calls `CashLedgerService::reverse`.

`CashLedgerService::reverse` protects the transaction row against a second reversal, but `PaymentController@destroy` performs the sale/bill and party-balance adjustments before calling it and never checks `$transaction->reversed_at`. A second request on the same payment row can reduce the paid amount and party balance again while only one reversal ledger row exists.

**Impact:** Repeated reversal can corrupt the sale paid amount, customer/supplier balance, and cash reconciliation.

**Recommended remediation:** Abort if `reversed_at` is already set. Perform reversal and all dependent adjustments atomically using the same row lock and idempotency semantics.

**Regression tests required:** Reverse the same payment twice; concurrent reversal requests.

---

#### H-02 — Payment idempotency is partial and can desynchronize the sale from the ledger

**Workflow:** Later customer/supplier payment.  
**Code path:** `PaymentService::recordCustomerPayment` / `recordSupplierPayment`; `PaymentController@store`.  
**Evidence:** `PaymentService.php:59-102`; `PaymentController.php:80-118`; `CashLedgerService::record` lines 42-57.

`PaymentService` updates the sale amount/status and party balance before writing the cash ledger. `CashLedgerService::record` returns an existing transaction when `event_key` already exists, but `PaymentService` does not inspect the returned `created` flag. A repeated request with the same supplied reference can reuse the existing cash row while still increasing `amount_paid` and adjusting party balance.

`PaymentController@store` similarly calls `PartyBalance::applyCash` without checking whether `record` actually created a new transaction.

**Impact:** A duplicate retry can increase a sale’s paid amount without a corresponding new cash movement.

**Recommended remediation:** Use an idempotency key per payment attempt. If the ledger event already exists, return the existing result without mutating the sale/party balance. Validate company ownership and payment amount inside the same transaction.

**Regression tests required:** Same payment reference twice; duplicate HTTP retry; payment row created but response fails.

---

#### H-03 — Sale-level discount is unbounded and can make totals negative

**Workflow:** Sale checkout / discount.  
**Code path:** `CreateSaleRequest` `discount` validation; `SaleService::create`; `TransactionSummary.tsx` / `SaleBill.tsx`.  
**Evidence:** `CreateSaleRequest.php:39`; `SaleService.php` grand total calculation; POS discount inputs.

Item discount percentage is validated, but sale-level `discount` only has `min:0`. `SaleService` computes:

```text
grand_total = subtotal - discount
```

without checking `discount <= subtotal`. A client can submit a discount larger than the subtotal, creating a negative sale total. The resulting payment status can still be `paid` or `unpaid`, and the cash ledger/payment fields may become inconsistent.

**Impact:** Corrupt sale totals, negative receivables, incorrect reports, and possible cash manipulation.

**Recommended remediation:** Validate discount against the server-computed subtotal and enforce the existing discount policy. Do not allow negative grand totals.

**Regression tests required:** Discount equal to subtotal, greater than subtotal, item + sale discount combination.

---

#### H-04 — Inventory adjustment has no request transaction and no responsible user

**Workflow:** Inventory adjustment.  
**Code path:** `InventoryController@adjust` → `InventoryService::recordTransaction` → `applyMovement`.  
**Evidence:** `InventoryController.php:116-139`; `InventoryService.php:254-328`.

The adjustment request has no `DB::transaction` wrapper. `applyMovement` saves the product stock change and then creates an `InventoryTransaction`. If movement creation fails after the product save, the stock change can remain without an audit movement.

The controller does not pass a user into the adjustment path, so the movement's `user` column is null. Reason is optional (`notes`). Before/after stock is not stored explicitly; only the resulting running balance is recorded.

**Impact:** Stock can change without a matching audit row; adjustments cannot be reliably attributed.

**Recommended remediation:** Wrap adjustment in a transaction, require/record the acting user and reason, and record before/after quantity or movement source metadata.

**Regression tests required:** Force movement creation failure; verify rollback; verify actor and reason persisted.

---

#### H-05 — Return contact and original document party are not validated

**Workflow:** Sale return / purchase return.  
**Code path:** `ReturnWorkflowController::store` → `ReturnService::validate` → `completeReturn`.  
**Evidence:** `ReturnService.php:75-87`; `ReturnService.php:240-278`.

`contact_id` is only checked through `CompanyGuard::contact`, which confirms same-company ownership. It does not verify that the contact is the original sale customer or purchase supplier. A return can therefore post the party balance and refund against a different company contact.

**Impact:** Wrong customer/supplier ledger adjustment; financial misposting.

**Recommended remediation:** Derive the return party from the original sale/purchase record or require an exact match. Reject mismatched contacts.

**Regression tests required:** Sale return with another customer; purchase return with another supplier.

---

#### H-06 — Checkout receipt is generated from client data, not the persisted sale

**Workflow:** Receipt / post-sale confirmation.  
**Code path:** `SaleBill.tsx` `doSubmitSale` `onSuccess`; `ReceiptDialog.tsx`.  
**Evidence:** `SaleBill.tsx` success branch; `ReceiptDialog.tsx:41`, `105-106`.

After a successful POST, the POS constructs a receipt with `saleId: sale-${Date.now()}` and `invoiceNumber: ${salePrefix}-${Date.now()}` from the client. It uses the local cart for items and totals. The dialog's “View Sale” link uses the fake ID, and print/share actions are prototype toasts.

The persisted sale is correct, but the displayed receipt can differ from the server's authoritative invoice, totals, and item snapshots.

**Impact:** Customer-facing receipt mismatch, invalid “View Sale” navigation, and weak auditability.

**Recommended remediation:** Return the created sale/invoice/items from the server and build the receipt from that response. Use the real invoice number and sale ID for print/share/view.

**Regression tests required:** Receipt data matches persisted sale; “View Sale” resolves; price-changed/partial payment receipt stays consistent.

---

#### H-07 — Sale cancellation concurrency and authorization

**Workflow:** Sale cancellation/void.  
**Code path:** `SaleController@destroy` → `RecordLifecycleService::delete` → `SalePolicy`.  
**Evidence:** `SaleController.php:97-110`; `RecordLifecycleService.php:86-102`; `SalePolicy.php:59-89`.

The route requires `sales.delete`, but the controller also invokes `authorize('lifecycle.delete-sales')`. The lifecycle gate is platform-only in `AppServiceProvider`, so company roles cannot cancel sales through this path.

`RecordLifecycleService::delete` calls `$record->lockForUpdate()` on the model instance, but the return value is discarded and no row-locked query is used. Two concurrent cancellation requests can both pass `canDelete` on stale instances and execute inventory/cash reversals twice. The soft-delete itself is a repeat guard only for later requests, not a concurrency guard.

**Impact:** Platform-only operational dependency; possible duplicate reversal under concurrent cancellation.

**Recommended remediation:** Decide whether company admins should have a scoped cancellation permission. Re-query and lock the sale inside the transaction, verify not already trashed, and make reversal idempotent.

**Regression tests required:** Company admin cancellation authorization; concurrent duplicate cancellation; cancellation with payment rows.

---

#### H-08 — Cash drawer / register session capability is missing

**Workflow:** Cash management / reconciliation.  
**Evidence:** No cash session/register model, table, route, service, or controller exists. Search for `cash_session`, `register_session`, `cash_drawer`, `opening_cash`, `closing_cash`, `expected_cash` finds no application implementation. `CashLedgerService` is the only cash store.

There is no session ownership, opening balance, closing balance, expected cash, actual cash, over/short, or session lock. Cash sales, refunds, and payouts are recorded in a company-wide ledger by date, not by cashier session.

**Impact:** Cash drawers cannot be independently reconciled; no cashier-level accountability; no operational control for shift handover.

**Recommended remediation:** Introduce a cash session/register layer if cashier-level cash control is required. Sales/payments/refunds should optionally carry a session ID and cash sessions should be closed only after pending transactions are resolved.

**Regression tests required:** Open/close session, expected vs actual, over/short, cashier ownership, close with pending transactions.

---

### Medium

#### M-01 — Inventory valuation uses selling prices as inventory cost

**Workflow:** Inventory valuation / financial reporting.  
**Evidence:** `InventoryService::getValuation` (`InventoryService.php:390-408`) calculates value as `product.stock_quantity * selling_units.min('sale_price')`.

This uses a selling price, not `company_product_stock.average_cost` or `last_purchase_cost`. The resulting stock value can be materially wrong, and it does not represent the cost basis used by COGS.

**Impact:** Incorrect stock valuation, margins, and financial reporting.

**Recommended remediation:** Value company stock using the company stock cost fields, with an explicit policy for uncosted opening stock.

**Regression tests required:** Valuation with average cost, last purchase cost, uncosted stock, and multiple companies.

---

#### M-02 — Cash-flow and payment reports do not distinguish cash from card/transfer

**Workflow:** Financial reconciliation.  
**Evidence:** `CashLedgerService::CASH_TYPES` includes collections/payouts/refunds regardless of `method`; `ReportService::getFinancialReport` sums collections/payouts without method separation or refunds.

Card, transfer, Easypaisa, and JazzCash are recorded in the same cash query as physical cash. No cash drawer or clearing account exists to reconcile gateway/card settlements. The legacy financial facade also computes net cash flow without refunds.

**Impact:** Cash-on-hand reporting can include non-cash receipts and omit refunds.

**Recommended remediation:** Define whether the ledger represents cash only or all receipts. Add method-level settlement/clearing reporting and include refunds in net cash flow.

---

#### M-03 — Pending-return creation and return-number generation are race-prone

**Workflow:** Return creation.  
**Evidence:** `ReturnService::generateReturnNumber` uses count + uniqueness loop; `createReturn` validation and creation are separate from later completion. `returns` has a company-scoped unique number, but no unique reservation on original item quantities.

Concurrent creates can race on number generation; the unique index catches the collision, but the request may fail and retry unpredictably. More importantly, quantity reservation is not represented in a separate table/row.

**Impact:** Failed/concurrent return creation, duplicate pending quantities, and operational retries.

**Recommended remediation:** Use a collision-safe sequence/lock and reserve returned quantities transactionally.

---

#### M-04 — Legacy return services bypass canonical inventory behavior

**Workflow:** Dormant legacy return paths, test coverage.  
**Evidence:** `app/Domains/Sales/Services/SaleReturnService.php`; `app/Domains/Purchasing/Services/PurchaseReturnService.php`; `SaleReturnTest` and `ArchivedProductTest` use `SaleReturnService`.

The legacy create methods write `products.stock_quantity` directly and create `InventoryTransaction` rows manually. They do not use `InventoryService`, the company stock lock, or the canonical return lifecycle. Their create routes are not registered, but they remain callable by code and are still tested.

**Impact:** Re-enabling either path would bypass the stronger canonical transaction/locking behavior.

**Recommended remediation:** Delete or fully migrate the legacy services. Replace tests that assert legacy behavior with canonical `ReturnService` tests.

---

#### M-05 — Missing database-level idempotency and return-line constraints

**Workflow:** All transaction workflows.  
**Evidence:** `sales` has `(company_id, invoice_number)` uniqueness; `financial_transactions` has `(company_id, event_key)` uniqueness; but there is no checkout idempotency key, no unique constraint on a return line per original item, and no unique sale/purchase request token.

Application-level validation is the only defense for several financial invariants.

**Impact:** A future code path, retry, or concurrency bug can create duplicates despite application checks.

**Recommended remediation:** Add request idempotency columns/constraints and return-reservation constraints only where the business model supports them.

---

#### M-06 — Sale cancellation does not expose a company-controlled void workflow

**Workflow:** Sale cancellation.  
**Evidence:** Route `sales.destroy` uses `company.permission:sales,delete`, then `SaleController@destroy` authorizes the platform-only `lifecycle.delete-sales` gate.

Company users with sales-delete permission cannot cancel a completed sale. They must rely on returns or platform administrators.

**Impact:** Operational dependency on platform staff; inconsistent authorization between route and controller.

**Recommended remediation:** Decide the intended policy. Either grant a scoped company void permission or document that cancellation is platform-only and remove misleading route permissions.

---

### Low

#### L-01 — Receipt print/share are prototype actions

`ReceiptDialog` shows “Receipt sent to printer (prototype)” and “Receipt link copied (prototype)” toasts instead of producing a persisted receipt artifact or printable document.

**Impact:** Receipt-handling expectation is unclear in production.

#### L-02 — Sale/Purchase payment methods are not stored on the document

The sale/purchase entity stores paid amounts but not the payment method. The method lives only in financial transactions. This complicates reconciliation when multiple payment attempts or reversals exist.

#### L-03 — Return disposition is limited to a `restock` boolean

The canonical return supports resellable vs non-resellable via `restock`, but there is no richer disposition (damaged, quarantine, supplier claim, etc.) or warehouse concept.

---

## E. Missing Capabilities

These are absent rather than merely buggy:

- Cash register/drawer sessions.
- Opening/closing cash and over/short reconciliation.
- Cashier session ownership and locking.
- Checkout idempotency keys and retry-safe sale creation.
- Split payments across multiple methods in one sale.
- Tax calculation and tax reporting.
- External payment authorization/settlement confirmation.
- A first-class sale void status separate from soft delete.
- Dedicated return quantity reservation.
- Rich return disposition beyond `restock`.
- A payment gateway/clearing-account model for card/transfer/wallet receipts.

---

## F. Test Coverage

### Existing coverage

- `tests/Feature/Sales/SalesTest.php`: sale creation, stock reduction, insufficient stock, invalid customer, search.
- `tests/Feature/Company/CompanySellingPriceTest.php`: authoritative pricing, overrides, manual override permission, discounts, custom units, historical snapshots, inventory cost independence.
- `tests/Feature/Payments/PaymentsTest.php`: later customer/supplier payments, overpayment rejection, outstanding balances.
- `tests/Feature/Returns/ReturnServiceTest.php`: full/partial/credit returns, non-restocking return, double completion, reversal, over-return rejection based on completed quantities.
- `tests/Feature/Returns/SaleReturnTest.php` and `PurchaseReturnTest.php`: legacy return services.
- `tests/Feature/Company/StockWorkflowIsolationTest.php`: company stock isolation across sale, purchase, and returns.
- `tests/Feature/Inventory/CostingTest.php`: weighted cost and COGS snapshots.
- `tests/Feature/Ledger/CashLedgerTest.php`: cash ledger event-key idempotency.
- `tests/Feature/Company/OperationalWriteIsolationTest.php`: cross-company write rejection and scoped unique constraints.
- `tests/Feature/Company/RecordAccessIsolationTest.php`: cross-company record access.
- `tests/Feature/Company/SecurityHardeningTest.php`: permissions and authentication.

### Existing baseline

Observed full suite: **408 passed, 13 failed**. The 13 failures are the known pre-existing set:

- architecture domain subdirectory expectation
- branding ×2
- dashboard inventory report shape
- database sale cascade
- example route redirect
- profile ×5
- reports inventory shape
- sales insufficient-stock expectation

No new failing tests were observed during this audit.

### Critical missing coverage

- Concurrent checkout against the same stock row.
- Duplicate POST/retry/idempotency.
- Initial payment amount/status cross-validation.
- Repeated payment reversal.
- Pending return over-return race.
- Tampered return base quantity/refund.
- Return contact mismatch.
- Inventory adjustment movement failure/rollback.
- Sale cancellation concurrency.
- Receipt payload matching persisted sale.
- Cash session open/close/reconciliation.

### Misleading or legacy coverage

`SaleReturnTest` and `ArchivedProductTest` use the legacy `SaleReturnService`, not the canonical `ReturnService` route. Their passing state does not prove canonical return safety.

---

## G. Recommended Implementation Roadmap

### Phase A — Critical checkout and return integrity

1. Add checkout idempotency key + unique constraint; disable checkout while in flight.
2. Resolve return quantities, prices, line totals, and refunds from original snapshots only.
3. Reserve/validate pending return quantities against all non-cancelled returns.
4. Revalidate return contact against the original customer/supplier.
5. Add regression tests for tampered returns and duplicate checkout.

### Phase B — Payment and reconciliation

1. Derive sale/purchase payment status from server totals.
2. Reject overpayment or explicitly model change/credit.
3. Fix explicit-zero payment handling.
4. Make payment reversal idempotent and atomic with sale/party updates.
5. Add payment retry/idempotency tests.

### Phase C — Cancellation, adjustments, and auditability

1. Make sale cancellation concurrency-safe with a real row lock.
2. Decide and document company vs platform cancellation policy.
3. Wrap inventory adjustments in a transaction, pass the acting user, and require a reason.
4. Replace/deprecate legacy return services.
5. Fix inventory valuation to use company cost fields.

### Phase D — Cash operations

If cashier-level control is required:

1. Add cash register sessions.
2. Link cash sales/refunds/payouts to sessions.
3. Add opening/closing/expected/actual/over-short.
4. Add session close protection and audit trail.

### Phase E — Reporting controls

1. Separate physical cash from card/transfer/wallet settlements.
2. Include refunds in net cash flow.
3. Reconcile sales, returns, payments, stock movements, and COGS in one report path.

---

## H. Deployment Risks

- Adding idempotency keys requires a schema migration and a unique `(company_id, idempotency_key)` constraint.
- Return quantity reservation may require a new table or locking strategy; existing pending returns must be audited before deployment.
- Cash session linking requires a nullable `cash_session_id` migration and backfill decisions.
- Changing payment status derivation may alter existing stored sales reporting; run reconciliation before and after.
- Fixing inventory valuation may change reported stock value materially; document the restatement and preserve historical snapshots.
- Sale cancellation policy changes affect authorization; test both company and platform roles.
- Avoid deleting legacy return services until all existing data and tests are migrated.

---

## Final Answer to the Audit Question

**Can Invenos reliably preserve financial and inventory correctness under normal cashier use, concurrent checkout, network failures, retries, returns, and cancellations?**

**Not yet, without controls.**

Normal-path sale creation is atomic and inventory writes are serialized by product locks. Company isolation and authoritative sale pricing are materially improved. However, duplicate checkout, client-trusted returns, payment status/amount mismatches, repeatable payment reversal, missing cash sessions, and inaccurate inventory valuation mean the repository does not yet meet a production financial-integrity standard.
