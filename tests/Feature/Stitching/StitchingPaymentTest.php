<?php

namespace Tests\Feature\Stitching;

use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\Enums\PaymentStatus;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingPaymentService;
use App\Models\FinancialTransaction;
use Illuminate\Validation\ValidationException;

class StitchingPaymentTest extends StitchingTestCase
{
    public function test_advance_payment_at_creation_updates_the_order(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType(), [
            'advance_amount' => '300',
            'advance_method' => 'cash',
        ]);

        $this->assertSame('300.00', (string) $order->paid_amount);
        $this->assertSame('700.00', (string) $order->outstanding_balance);
        $this->assertSame(PaymentStatus::Partial, $order->payment_status);

        $payment = FinancialTransaction::where('source_type', 'stitching_order')
            ->where('source_id', $order->id)
            ->firstOrFail();

        $this->assertSame('collection', $payment->type);
        $this->assertSame('in', $payment->direction);
        $this->assertSame($customer->id, $payment->contact_id);
        $this->assertSame($this->stitchingCompany->id, $payment->company_id);
    }

    public function test_partial_and_full_payments_settle_the_order(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType());
        $service = app(StitchingPaymentService::class);

        $first = $service->record($order, $this->payment('400'), $this->admin);
        $this->assertFalse($first['duplicate']);
        $this->assertSame(PaymentStatus::Partial, $first['order']->payment_status);
        $this->assertSame('600.00', (string) $first['order']->outstanding_balance);

        $second = $service->record($order->fresh(), $this->payment('600'), $this->admin);
        $this->assertSame(PaymentStatus::Paid, $second['order']->payment_status);
        $this->assertSame('0.00', (string) $second['order']->outstanding_balance);
        $this->assertSame(2, FinancialTransaction::where('source_type', 'stitching_order')->where('source_id', $order->id)->count());
    }

    public function test_payment_cannot_exceed_outstanding_balance(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->expectException(ValidationException::class);
        app(StitchingPaymentService::class)->record($order, $this->payment('1000.01'), $this->admin);
    }

    public function test_idempotency_key_prevents_duplicate_payment_recording(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $service = app(StitchingPaymentService::class);
        $payment = new RecordStitchingPaymentData('250', 'cash', null, null, null, 'counter-1');

        $first = $service->record($order, $payment, $this->admin);
        $second = $service->record($order->fresh(), $payment, $this->admin);

        $this->assertFalse($first['duplicate']);
        $this->assertTrue($second['duplicate']);
        $this->assertSame($first['transaction']->id, $second['transaction']->id);
        $this->assertSame('250.00', (string) $second['order']->paid_amount);
        $this->assertSame(1, FinancialTransaction::where('source_type', 'stitching_order')->where('source_id', $order->id)->count());
    }

    public function test_idempotency_key_reuse_with_a_different_amount_is_rejected(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $service = app(StitchingPaymentService::class);

        $service->record($order, $this->payment('100', 'dup-key'), $this->admin);

        $this->expectException(ValidationException::class);
        $service->record($order->fresh(), $this->payment('200', 'dup-key'), $this->admin);
    }

    public function test_reversal_writes_a_compensating_row_and_restores_balances(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType());
        $service = app(StitchingPaymentService::class);

        $recorded = $service->record($order, $this->payment('400'), $this->admin);
        $this->assertSame(600.0, (float) $customer->fresh()->current_balance);

        $reversal = $service->reverse($recorded['transaction']->id, $this->admin, 'Wrong amount.');

        $this->assertSame('0.00', (string) $order->fresh()->paid_amount);
        $this->assertSame(PaymentStatus::Unpaid, $order->fresh()->payment_status);
        $this->assertSame('1000.00', (string) $order->fresh()->outstanding_balance);
        $this->assertSame(1000.0, (float) $customer->fresh()->current_balance);
        $this->assertNotNull($reversal->reversal_of_id);
        $this->assertNotNull($recorded['transaction']->fresh()->reversed_at);
    }

    public function test_the_same_payment_cannot_be_reversed_twice(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $service = app(StitchingPaymentService::class);
        $recorded = $service->record($order, $this->payment('400'), $this->admin);

        $service->reverse($recorded['transaction']->id, $this->admin);

        $this->expectException(ValidationException::class);
        $service->reverse($recorded['transaction']->id, $this->admin);
    }

    public function test_a_cancelled_order_cannot_receive_payments(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        app(StitchingOrderService::class)
            ->cancel($order, 'Customer changed plans.', $this->admin);

        $this->expectException(ValidationException::class);
        app(StitchingPaymentService::class)->record($order->fresh(), $this->payment('100'), $this->admin);
    }

    public function test_payment_cache_always_matches_the_ledger(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $service = app(StitchingPaymentService::class);

        $service->record($order, $this->payment('123.45'), $this->admin);

        $this->assertSame(
            $service->paidTotal($order->fresh()),
            (string) $order->fresh()->paid_amount,
        );
    }

    private function payment(string $amount, ?string $key = null): RecordStitchingPaymentData
    {
        return new RecordStitchingPaymentData($amount, 'cash', null, null, null, $key);
    }
}
