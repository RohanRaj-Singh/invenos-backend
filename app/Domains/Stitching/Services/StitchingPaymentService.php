<?php

namespace App\Domains\Stitching\Services;

use App\Domains\Company\Services\CompanyScope;
use App\Domains\Ledger\CashLedgerService;
use App\Domains\Ledger\PartyBalance;
use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\Enums\OrderEventType;
use App\Domains\Stitching\Enums\PaymentStatus;
use App\Domains\Stitching\Support\Money;
use App\Models\FinancialTransaction;
use App\Models\StitchingOrder;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Stitching money, on the shared cash ledger.
 *
 * Payments are ordinary `financial_transactions` rows tagged with
 * source_type=stitching_order and source_id=<order>. There is no second
 * ledger: the order's paid/outstanding columns are caches recomputed from
 * those rows inside the same locked transaction, so the ledger is always the
 * source of truth and can never drift from the order.
 */
class StitchingPaymentService
{
    public const SOURCE_TYPE = 'stitching_order';

    public function __construct(
        private readonly CashLedgerService $ledger,
    ) {}

    /**
     * Record a payment against an order.
     *
     * @return array{transaction: FinancialTransaction, duplicate: bool, order: StitchingOrder}
     */
    public function record(StitchingOrder $order, RecordStitchingPaymentData $data, User $actor): array
    {
        $companyId = (int) $order->company_id;

        return DB::transaction(function () use ($order, $data, $actor, $companyId) {
            $locked = StitchingOrder::forCompany($companyId)->lockForUpdate()->findOrFail($order->id);

            if ($locked->isCancelled()) {
                throw ValidationException::withMessages([
                    'amount' => 'A cancelled order cannot receive payments.',
                ]);
            }

            $amount = Money::of($data->amount);

            if (! Money::isPositive($amount)) {
                throw ValidationException::withMessages([
                    'amount' => 'The payment amount must be greater than zero.',
                ]);
            }

            if (! in_array($data->method, config('stitching.payment_methods', []), true)) {
                throw ValidationException::withMessages([
                    'method' => 'Unknown payment method.',
                ]);
            }

            $paid = $this->paidTotal($locked);
            $outstanding = Money::sub((string) $locked->total_amount, $paid);

            if (! Money::isPositive($outstanding)) {
                throw ValidationException::withMessages([
                    'amount' => 'The order is already fully paid.',
                ]);
            }

            if (Money::compare($amount, $outstanding) > 0) {
                throw ValidationException::withMessages([
                    'amount' => "The payment exceeds the outstanding balance of {$outstanding}.",
                ]);
            }

            $sequence = FinancialTransaction::forCompany($companyId)
                ->where('source_type', self::SOURCE_TYPE)
                ->where('source_id', $locked->id)
                ->count() + 1;

            $reference = trim((string) $data->reference) !== ''
                ? trim((string) $data->reference)
                : 'STP-'.$locked->order_number.'-'.str_pad((string) $sequence, 2, '0', STR_PAD_LEFT);

            $idempotency = trim((string) $data->idempotencyKey) !== ''
                ? trim((string) $data->idempotencyKey)
                : 'seq:'.$sequence;

            $eventKey = 'stitching-payment:'.$locked->id.':'.$idempotency;

            $result = $this->ledger->record([
                'contact_id' => $locked->contact_id,
                'direction' => 'in',
                'type' => 'collection',
                'date' => $data->date ?: now()->toDateString(),
                'amount' => $amount,
                'method' => $data->method,
                'reference' => $reference,
                'description' => "Stitching payment for {$locked->order_number}",
                'source_type' => self::SOURCE_TYPE,
                'source_id' => $locked->id,
                'event_key' => $eventKey,
                'created_by' => $actor->username ?? $actor->name,
                'collected_by_id' => $actor->id,
            ]);

            if (! $result['created']) {
                if (Money::compare((string) $result['transaction']->amount, $amount) !== 0) {
                    throw ValidationException::withMessages([
                        'idempotency_key' => 'This idempotency key was already used for a different payment amount.',
                    ]);
                }

                return [
                    'transaction' => $result['transaction'],
                    'duplicate' => true,
                    'order' => $locked->fresh(),
                ];
            }

            if ($locked->contact !== null) {
                PartyBalance::applyCash($locked->contact, 'collection', Money::toFloat($amount));
            }

            $this->refreshCache($locked);

            $locked->events()->create([
                'type' => OrderEventType::PaymentRecorded->value,
                'to_value' => $amount,
                'meta' => [
                    'financial_transaction_id' => $result['transaction']->id,
                    'amount' => $amount,
                    'method' => $data->method,
                    'reference' => $reference,
                    'notes' => $data->notes,
                ],
                'notes' => $data->notes,
                'user_id' => $actor->id,
            ]);

            return [
                'transaction' => $result['transaction'],
                'duplicate' => false,
                'order' => $locked->fresh(),
            ];
        });
    }

    /**
     * Reverse a stitching payment with a compensating ledger row.
     */
    public function reverse(int $transactionId, User $actor, ?string $reason = null): FinancialTransaction
    {
        $companyId = app(CompanyScope::class)->requireId();

        return DB::transaction(function () use ($transactionId, $actor, $reason, $companyId) {
            $payment = FinancialTransaction::forCompany($companyId)->lockForUpdate()->findOrFail($transactionId);

            if ($payment->source_type !== self::SOURCE_TYPE || $payment->source_id === null) {
                throw ValidationException::withMessages([
                    'payment' => 'This transaction does not belong to a stitching order.',
                ]);
            }

            if ($payment->reversed_at !== null) {
                throw ValidationException::withMessages([
                    'payment' => 'This payment has already been reversed.',
                ]);
            }

            if ($payment->reversal_of_id !== null) {
                throw ValidationException::withMessages([
                    'payment' => 'A reversal cannot be reversed.',
                ]);
            }

            if (! in_array($payment->type, ['collection', 'refund'], true)) {
                throw ValidationException::withMessages([
                    'payment' => 'Only stitching collections and refunds can be reversed.',
                ]);
            }

            $order = StitchingOrder::forCompany($companyId)->lockForUpdate()->findOrFail($payment->source_id);
            $reason = trim((string) $reason) !== '' ? trim((string) $reason) : 'Stitching payment reversed';

            $reversal = $this->ledger->reverse($payment, $reason, $actor->username ?? $actor->name);

            if ($payment->contact !== null) {
                PartyBalance::reverseCash($payment->contact, $payment->type, (float) $payment->amount);
            }

            $this->refreshCache($order);

            $order->events()->create([
                'type' => OrderEventType::PaymentReversed->value,
                'from_value' => Money::of((string) $payment->amount),
                'meta' => [
                    'financial_transaction_id' => $payment->id,
                    'reversal_id' => $reversal->id,
                    'amount' => Money::of((string) $payment->amount),
                    'method' => $payment->method,
                    'reference' => $payment->reference,
                    'reason' => $reason,
                ],
                'notes' => $reason,
                'user_id' => $actor->id,
            ]);

            return $reversal;
        });
    }

    /**
     * Net amount applied to the order, derived from the ledger.
     *
     * Only active originals count. A reversed payment is excluded (it is no
     * longer applied) and its compensating row is excluded too: the reversal
     * already exists to restore cash and the contact balance, so counting it
     * here as well would subtract the amount twice.
     */
    public function paidTotal(StitchingOrder $order): string
    {
        $rows = FinancialTransaction::forCompany((int) $order->company_id)
            ->where('source_type', self::SOURCE_TYPE)
            ->where('source_id', $order->id)
            ->whereIn('type', ['collection', 'refund'])
            ->whereNull('reversed_at')
            ->whereNull('reversal_of_id')
            ->get(['direction', 'amount']);

        $net = '0';

        foreach ($rows as $row) {
            $net = $row->direction === 'in'
                ? Money::add($net, (string) $row->amount)
                : Money::sub($net, (string) $row->amount);
        }

        return Money::isNegative($net) ? '0.00' : Money::of($net);
    }

    public function refreshCache(StitchingOrder $order): void
    {
        $paid = $this->paidTotal($order);
        $outstanding = $order->isCancelled()
            ? '0.00'
            : Money::max('0', Money::sub((string) $order->total_amount, $paid));

        $order->forceFill([
            'paid_amount' => $paid,
            'outstanding_balance' => $outstanding,
            'payment_status' => PaymentStatus::derive((string) $order->total_amount, $paid),
        ])->save();
    }
}
