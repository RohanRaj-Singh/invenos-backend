# Invenos — Checkout Idempotency

**Status:** Implemented (Phase A1)  
**Scope:** Checkout idempotency and duplicate sale prevention only.  
**Related:** `docs/audits/pos-transaction-integrity-audit.md`

---

## 1. Design

Checkout idempotency is enforced in two layers:

1. A client-generated `checkout_idempotency_key` travels with the POS checkout request.
2. A database unique constraint on `(company_id, checkout_key)` makes the sale row itself the durable idempotency record.

The existing `SaleService` transaction, product locking, authoritative price resolution, inventory movements, and ledger writes are preserved.

No separate sale creation endpoint was introduced.

## 2. Database

Migration:

```text
database/migrations/2026_11_10_000004_add_checkout_idempotency_to_sales.php
```

New nullable columns on `sales`:

| Column | Purpose |
| --- | --- |
| `checkout_key` | Client checkout intent key |
| `checkout_fingerprint` | Server-computed canonical payload hash |

Unique index:

```text
sales_company_checkout_key_unique (company_id, checkout_key)
```

Existing sales have `NULL` in both columns and remain valid. MySQL permits multiple `NULL` values in the unique index, so historical sales are unaffected.

## 3. Key lifecycle

- The POS generates a random key with `crypto.randomUUID()` when the first checkout submission begins.
- The key is saved with the cart in `sessionStorage`, so an uncertain response can be retried after a page reload without creating a second sale.
- The key is retained when the request fails, times out, or returns an uncertain result.
- A retry with the same cart and payment state reuses the key.
- A confirmed success clears the key.
- Clearing the cart, holding a sale, or materially changing cart/discount/customer/payment state after an attempt clears the key so the next checkout starts a new intent.
- The key is never trusted as a company identifier; company context is always resolved server-side.

## 4. Payload fingerprint

`CheckoutFingerprintService` computes the fingerprint on the server from `CreateSaleData` and the bypass-stock flag.

It normalizes:

- item product, selling unit, custom unit,
- quantities and base quantities,
- line price/total/discount,
- manual price override,
- customer,
- sale discount,
- amount paid,
- payment method/status,
- source.

The generated invoice number and date are excluded because the server may generate different values on a legitimate retry. Item order is canonicalized before hashing.

## 5. Transaction and concurrency behavior

On checkout:

1. Resolve company context server-side.
2. Compute the server fingerprint.
3. Look up an existing sale by `(company_id, checkout_key)`.
4. If it exists and the fingerprint matches, return the existing sale.
5. If it exists and the fingerprint differs, throw a 409 conflict.
6. Otherwise create the sale inside the existing `DB::transaction`.
7. If a concurrent request wins the unique-key race, the losing insert raises a unique constraint violation. The service catches only the checkout-key violation, reloads the committed sale, and returns it if the fingerprint matches; otherwise it returns a 409 conflict.

The pre-check is an optimization only. The database unique constraint is the authoritative duplicate protection.

If the sale transaction fails for any other reason (stock, validation, inventory, ledger), the whole transaction rolls back, including the sale row and its key. The key is therefore reusable for a safe retry.

## 6. Retry and recovery

A retry with the same key and payload after a committed sale:

- returns the existing sale,
- does not create another sale,
- does not create another sale item,
- does not deduct inventory again,
- does not create another inventory movement,
- does not create another initial payment or ledger entry.

The HTTP response remains the existing redirect contract: both the original request and a successful replay redirect to the same persisted sale detail route.

## 7. API contract

Checkout accepts:

```json
{
  "checkout_idempotency_key": "550e8400-e29b-41d4-a716-446655440000",
  "items": []
}
```

The key is optional for non-POS/legacy callers. Interactive POS always sends it. Requests without a key retain the old non-idempotent behavior; this is documented as a compatibility boundary, not a guarantee for legacy callers.

Payload conflicts return HTTP `409` with a JSON message. The existing sale remains unchanged.

## 8. Frontend

`resources/js/Pages/pos/SaleBill.tsx` now:

- generates a UUID key on the first checkout attempt,
- reuses it on uncertain/error retries,
- sends it as `checkout_idempotency_key`,
- ignores duplicate submissions while a checkout is in flight,
- disables the desktop confirm button, payment record button, and mobile confirm button while processing,
- only clears/reset the cart after confirmed success,
- resets the key on success, clear, hold, or material cart/payment changes.

Button disabling is supplementary; the server and database remain authoritative.

## 9. Testing

Added `tests/Feature/Sales/CheckoutIdempotencyTest.php` covering:

- same key + same payload returns one sale and one set of effects,
- same key + different payload returns 409 and creates no second sale,
- failed transaction does not consume the key and can be retried,
- same key in different companies creates company-scoped sales,
- direct service replay/conflict behavior.

True concurrent HTTP checkout was not executed because the test suite does not run independent concurrent database transactions. The unique constraint and the post-violation recovery path are covered; concurrent behavior should be exercised in a deployment-like concurrency test or load test.

## 10. Known limitations

- Legacy callers that omit `checkout_idempotency_key` are not protected by this mechanism.
- Conflict responses are JSON `409`; the Inertia POS may surface them through global error handling rather than a dedicated inline conflict UI.
- Idempotency covers checkout only. Later payment retries, returns, and cancellation require their own protections from the audit remediation roadmap.
- The fingerprint includes submitted client values because those values define the checkout intent; authoritative pricing and totals are still resolved server-side.

## 11. Deployment

Run migrations normally:

```bash
php artisan migrate
```

No backfill is required. Existing sales remain `NULL`-keyed and unchanged.

The frontend must be rebuilt and deployed so POS sends the key and reuses it on retries. Older POS clients continue to work without checkout idempotency until upgraded.
