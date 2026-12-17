<?php

namespace App\Domains\Payments\Services;

use App\Domains\Payments\DTOs\RecordPaymentData;
use App\Models\FinancialTransaction;
use App\Models\PurchaseBill;
use App\Models\Sale;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class PaymentService
{
    /**
     * Search recorded payments (collection/payout only — not invoice records).
     */
    public function search(
        string $query = '',
        string $type = '',
        string $dateFrom = '',
        string $dateTo = '',
        int $perPage = 25,
        string $method = '',
        ?int $collectedById = null,
    ): LengthAwarePaginator {
        $q = FinancialTransaction::with('contact')
            // Only actual payments. `invoice` rows are credit memos and
            // `advance` rows are money held on account, not a payment for a
            // bill — both are excluded here so the list stays "money that
            // settled something".
            ->whereIn('type', ['collection', 'payout']) // only actual payments
            // Reversals and restorations are ledger history, not payments: they
            // are shown in the cash ledger, never in this list.
            ->whereNull('reversal_of_id')
            ->whereNull('restoration_of_id');

        if ($query) {
            $q->where(function ($q) use ($query) {
                $q->where('reference', 'like', "%{$query}%")
                  ->orWhereHas('contact', fn ($c) => $c->where('name', 'like', "%{$query}%"));
            });
        }
        if ($type) {
            $q->where('type', $type);
        }
        if ($dateFrom) {
            $q->whereDate('date', '>=', $dateFrom);
        }
        if ($dateTo) {
            $q->whereDate('date', '<=', $dateTo);
        }
        if ($method) {
            $q->where('method', $method);
        }
        if ($collectedById !== null) {
            $q->where('collected_by_id', $collectedById);
        }
        return $q->orderBy('created_at', 'desc')->paginate($perPage);
    }

    /**
     * Get outstanding invoices and bills for the payments page.
     */
    public function getOutstandingBalances(): array
    {
        return [
            'customer_outstanding' => Sale::with('customer')
                ->where('outstanding_balance', '>', 0)
                ->orderBy('outstanding_balance', 'desc')
                ->get()
                ->toArray(),
            'supplier_payables' => PurchaseBill::with('supplier')
                ->where('outstanding_balance', '>', 0)
                ->orderBy('outstanding_balance', 'desc')
                ->get()
                ->toArray(),
        ];
    }

    public function recordCustomerPayment(RecordPaymentData $data): array
    {
        return DB::transaction(function () use ($data) {
            $sale = Sale::lockForUpdate()->findOrFail($data->transactionId);

            // Idempotency must be resolved BEFORE the paid/remaining guards. A
            // client retry of the same reference is a no-op that reports success,
            // not an error — checking the balance first turned retries into
            // "already fully paid" failures after the first one settled the sale.
            $sequence = FinancialTransaction::where('linked_sale_id', $sale->id)
                ->where('type', 'collection')->count() + 1;
            $reference = $data->reference ?: "PMT-{$sale->invoice_number}-{$sequence}";
            $eventKey = 'collection:' . ($sale->customer_id ?? 'walkin') . ':' . $reference;

            $existing = FinancialTransaction::where('event_key', $eventKey)->first();
            if ($existing) {
                return ['transaction' => $existing, 'sale' => $sale->fresh(), 'duplicate' => true];
            }

            if ($sale->payment_status === 'paid') {
                throw new \RuntimeException('Sale is already fully paid.');
            }
            $remaining = $sale->grand_total - $sale->amount_paid;
            if ($data->amount > $remaining) {
                throw new \RuntimeException("Payment of {$data->amount} exceeds remaining balance of {$remaining}.");
            }

            // Write the ledger row BEFORE mutating the document: `record()` is
            // idempotent on event_key, and mutating first meant a replayed
            // reference incremented amount_paid twice while only one cash row
            // existed. If this row already exists, nothing is applied at all.
            $result = app(\App\Domains\Ledger\CashLedgerService::class)->record([
                'contact_id' => $sale->customer_id,
                'direction' => 'in', 'type' => 'collection',
                'date' => $data->date ?: now()->toDateString(),
                'amount' => $data->amount,
                'method' => $data->method,
                'reference' => $reference,
                'description' => "Payment received for {$sale->invoice_number}",
                'linked_sale_id' => $sale->id,
                'source_type' => 'sale', 'source_id' => $sale->id,
                'event_key' => $eventKey,
                'created_by' => auth()->user()?->username ?? $data->createdBy,
                'collected_by_id' => auth()->id(),
            ]);

            if (! $result['created']) {
                return ['transaction' => $result['transaction'], 'sale' => $sale->fresh(), 'duplicate' => true];
            }

            $newPaid = $sale->amount_paid + $data->amount;
            $newOutstanding = $sale->grand_total - $newPaid;
            $sale->update([
                'amount_paid' => $newPaid,
                'outstanding_balance' => $newOutstanding,
                'payment_status' => $newOutstanding <= 0 ? 'paid' : 'partial',
            ]);

            // Reduce customer balance — they paid, so they owe less
            if ($sale->customer) {
                \App\Domains\Ledger\PartyBalance::applyCash($sale->customer, 'collection', (float) $data->amount);
            }

            DB::afterCommit(fn () => event(new \App\Events\PaymentRecorded(
                (int) $result['transaction']->id,
                (int) $sale->company_id,
            )));

            return ['transaction' => $result['transaction'], 'sale' => $sale->fresh()];
        });
    }

    public function recordSupplierPayment(RecordPaymentData $data): array
    {
        return DB::transaction(function () use ($data) {
            $bill = PurchaseBill::lockForUpdate()->findOrFail($data->transactionId);

            // Resolve idempotency first — see the customer path.
            $sequence = FinancialTransaction::where('linked_purchase_id', $bill->id)
                ->where('type', 'payout')->count() + 1;
            $reference = $data->reference ?: "PMT-{$bill->invoice_ref}-{$sequence}";
            $eventKey = 'payout:' . $bill->supplier_id . ':' . $reference;

            $existing = FinancialTransaction::where('event_key', $eventKey)->first();
            if ($existing) {
                return ['transaction' => $existing, 'purchase' => $bill->fresh(), 'duplicate' => true];
            }

            if ($bill->payment_status === 'paid') {
                throw new \RuntimeException('Purchase is already fully paid.');
            }
            $remaining = $bill->total_amount - $bill->amount_paid;
            if ($data->amount > $remaining) {
                throw new \RuntimeException("Payment of {$data->amount} exceeds remaining balance of {$remaining}.");
            }

            // Ledger first, for the same idempotency reason as the customer path.
            $result = app(\App\Domains\Ledger\CashLedgerService::class)->record([
                'contact_id' => $bill->supplier_id,
                'direction' => 'out', 'type' => 'payout',
                'date' => $data->date ?: now()->toDateString(),
                'amount' => $data->amount,
                'method' => $data->method,
                'reference' => $reference,
                'description' => "Payment made for {$bill->invoice_ref}",
                'linked_purchase_id' => $bill->id,
                'source_type' => 'purchase_bill', 'source_id' => $bill->id,
                'event_key' => $eventKey,
                'created_by' => auth()->user()?->username ?? $data->createdBy,
                'collected_by_id' => auth()->id(),
            ]);

            if (! $result['created']) {
                return ['transaction' => $result['transaction'], 'purchase' => $bill->fresh(), 'duplicate' => true];
            }

            $newPaid = $bill->amount_paid + $data->amount;
            $newOutstanding = $bill->total_amount - $newPaid;
            $bill->update([
                'amount_paid' => $newPaid,
                'outstanding_balance' => $newOutstanding,
                'payment_status' => $newOutstanding <= 0 ? 'paid' : 'partial',
            ]);

            // Reduce supplier balance — we paid, so we owe less
            if ($bill->supplier) {
                \App\Domains\Ledger\PartyBalance::applyCash($bill->supplier, 'payout', (float) $data->amount);
            }

            DB::afterCommit(fn () => event(new \App\Events\PaymentRecorded(
                (int) $result['transaction']->id,
                (int) $bill->company_id,
            )));

            return ['transaction' => $result['transaction'], 'purchase' => $bill->fresh()];
        });
    }
}
