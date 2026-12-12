<?php

namespace Tests\Feature\Stitching;

use App\Domains\Ledger\PartyLedgerService;
use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\Enums\PaymentStatus;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingPaymentService;
use App\Domains\Stitching\Support\Money;
use App\Models\Contact;
use App\Models\FinancialTransaction;
use App\Models\StitchingOrder;
use Illuminate\Validation\ValidationException;

/**
 * Every way money can enter, leave or be reversed on a stitching order must
 * leave four views of the truth in agreement: the order's cached columns, the
 * financial transactions, the contact balance and the party statement.
 */
class StitchingFinancialIntegrityTest extends StitchingTestCase
{
    public function test_unpaid_cancellation_returns_the_receivable_to_zero(): void
    {
        [$customer, $order] = $this->order();

        app(StitchingOrderService::class)->cancel($order, 'Customer changed plans.', $this->admin);

        $this->assertSame('0.00', (string) $order->fresh()->paid_amount);
        $this->assertSame('0.00', $order->fresh()->refundDue());
        $this->assertReconciles($customer, $order);
        $this->assertSame(0.0, (float) $customer->fresh()->current_balance);
    }

    public function test_partially_paid_cancellation_keeps_payments_as_credit(): void
    {
        [$customer, $order] = $this->order();
        $this->pay($order, '400');

        app(StitchingOrderService::class)->cancel($order->fresh(), 'Fabric unavailable.', $this->admin);

        $this->assertSame('400.00', (string) $order->fresh()->paid_amount);
        $this->assertSame('400.00', $order->fresh()->refundDue());
        $this->assertReconciles($customer, $order);
        $this->assertSame(-400.0, (float) $customer->fresh()->current_balance);
        $this->assertSame(0, $this->reversals($order)->count());
    }

    public function test_fully_paid_cancellation_leaves_the_whole_amount_refundable(): void
    {
        [$customer, $order] = $this->order();
        $this->pay($order, '1000');

        app(StitchingOrderService::class)->cancel($order->fresh(), 'Order cannot be made.', $this->admin);

        $this->assertSame('1000.00', $order->fresh()->refundDue());
        $this->assertReconciles($customer, $order);
        $this->assertSame(-1000.0, (float) $customer->fresh()->current_balance);
    }

    public function test_partial_payment_reversal(): void
    {
        [$customer, $order] = $this->order();
        $this->pay($order, '300');
        $this->pay($order, '300');
        $first = $this->payments($order)->firstOrFail();

        app(StitchingPaymentService::class)->reverse($first->id, $this->admin, 'Wrong amount.');

        $this->assertSame('300.00', (string) $order->fresh()->paid_amount);
        $this->assertReconciles($customer, $order);
        $this->assertSame(700.0, (float) $customer->fresh()->current_balance);
        $this->assertSame(1, $this->reversals($order)->count());
    }

    public function test_full_payment_reversal(): void
    {
        [$customer, $order] = $this->order();
        $this->pay($order, '400');
        $payment = $this->payments($order)->firstOrFail();

        app(StitchingPaymentService::class)->reverse($payment->id, $this->admin);

        $this->assertSame('0.00', (string) $order->fresh()->paid_amount);
        $this->assertSame('unpaid', $order->fresh()->payment_status->value);
        $this->assertReconciles($customer, $order);
        $this->assertSame(1000.0, (float) $customer->fresh()->current_balance);
    }

    public function test_multiple_payments_with_individual_reversals(): void
    {
        [$customer, $order] = $this->order();
        $this->pay($order, '300');
        $this->pay($order, '300');
        $service = app(StitchingPaymentService::class);

        foreach ($this->payments($order)->pluck('id') as $id) {
            $service->reverse($id, $this->admin);
            $this->assertReconciles($customer, $order);
        }

        $this->assertSame('0.00', (string) $order->fresh()->paid_amount);
        $this->assertSame(1000.0, (float) $customer->fresh()->current_balance);
        $this->assertSame(2, $this->reversals($order)->count());
    }

    public function test_payment_reversed_before_cancellation(): void
    {
        [$customer, $order] = $this->order();
        $this->pay($order, '400');
        $payment = $this->payments($order)->firstOrFail();
        app(StitchingPaymentService::class)->reverse($payment->id, $this->admin);

        app(StitchingOrderService::class)->cancel($order->fresh(), 'Cancelled after reversal.', $this->admin);

        $this->assertSame('0.00', $order->fresh()->refundDue());
        $this->assertReconciles($customer, $order);
        $this->assertSame(0.0, (float) $customer->fresh()->current_balance);
    }

    public function test_cancellation_followed_by_partial_refund(): void
    {
        [$customer, $order] = $this->order();
        $this->pay($order, '300');
        $this->pay($order, '300');
        app(StitchingOrderService::class)->cancel($order->fresh(), 'Cancelled.', $this->admin);

        $first = $this->payments($order)->firstOrFail();
        app(StitchingPaymentService::class)->reverse($first->id, $this->admin, 'Refunded in cash.');

        $this->assertSame('300.00', $order->fresh()->refundDue());
        $this->assertReconciles($customer, $order);
        $this->assertSame(-300.0, (float) $customer->fresh()->current_balance);
    }

    public function test_duplicate_reversal_requests_are_rejected_without_side_effects(): void
    {
        [$customer, $order] = $this->order();
        $this->pay($order, '400');
        $payment = $this->payments($order)->firstOrFail();
        $service = app(StitchingPaymentService::class);
        $service->reverse($payment->id, $this->admin);
        $rowsBefore = FinancialTransaction::forCompany($this->stitchingCompany->id)->count();

        try {
            $service->reverse($payment->id, $this->admin);
            $this->fail('A second reversal must be rejected.');
        } catch (ValidationException) {
            // expected
        }

        $this->assertSame($rowsBefore, FinancialTransaction::forCompany($this->stitchingCompany->id)->count());
        $this->assertReconciles($customer, $order);
    }

    /** @return array{0: Contact, 1: StitchingOrder} */
    private function order(): array
    {
        $customer = $this->customer(['opening_balance' => 0]);
        $order = $this->createOrder($customer, $this->garmentType());

        $this->assertSame(1000.0, (float) $customer->fresh()->current_balance);

        return [$customer, $order];
    }

    private function pay(StitchingOrder $order, string $amount): void
    {
        app(StitchingPaymentService::class)->record(
            $order->fresh(),
            new RecordStitchingPaymentData($amount, 'cash', null, null, null, null),
            $this->admin,
        );
    }

    private function payments(StitchingOrder $order)
    {
        return FinancialTransaction::forCompany($this->stitchingCompany->id)
            ->where('source_type', 'stitching_order')
            ->where('source_id', $order->id)
            ->whereNull('reversal_of_id')
            ->orderBy('id');
    }

    private function reversals(StitchingOrder $order)
    {
        return FinancialTransaction::forCompany($this->stitchingCompany->id)
            ->where('source_type', 'stitching_order')
            ->where('source_id', $order->id)
            ->whereNotNull('reversal_of_id');
    }

    private function assertReconciles(Contact $customer, StitchingOrder $order): void
    {
        $order = $order->fresh();
        $paid = app(StitchingPaymentService::class)->paidTotal($order);
        $statement = app(PartyLedgerService::class)
            ->statement($customer->fresh(), '2000-01-01', '2100-01-01', 'customer');

        $this->assertSame($paid, (string) $order->paid_amount, 'order cache matches the ledger');

        $expectedOutstanding = $order->isCancelled() ? '0.00' : Money::max('0', Money::sub((string) $order->total_amount, $paid));
        $this->assertSame($expectedOutstanding, (string) $order->outstanding_balance, 'outstanding is consistent');

        $this->assertSame(
            $order->isCancelled() ? $paid : '0.00',
            $order->refundDue(),
            'refund due is exactly the paid amount of a cancelled order',
        );

        $this->assertSame(
            PaymentStatus::derive((string) $order->total_amount, $paid),
            $order->payment_status,
            'payment status is derived from the ledger',
        );

        $this->assertSame(
            round($statement['summary']['closing_balance'], 2),
            round((float) $customer->fresh()->current_balance, 2),
            'party statement matches the contact balance',
        );

        $this->assertSame(
            round($statement['summary']['opening_balance'] + $statement['summary']['total_debit'] - $statement['summary']['total_credit'], 2),
            round($statement['summary']['closing_balance'], 2),
            'statement arithmetic is self-consistent',
        );

        if ($order->isCancelled()) {
            $this->assertNull(
                collect($statement['rows'])->firstWhere('type', 'Stitching'),
                'a cancelled order is not an active receivable',
            );
        }

        $reversedOriginals = $this->payments($order)->whereNotNull('reversed_at')->count();
        $this->assertSame($reversedOriginals, $this->reversals($order)->count(), 'one reversal per reversed payment');
    }
}
