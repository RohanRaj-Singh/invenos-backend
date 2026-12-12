<?php

namespace Tests\Feature\Stitching;

use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\Enums\ProductionStatus;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingPaymentService;
use Illuminate\Validation\ValidationException;

class StitchingCancellationTest extends StitchingTestCase
{
    public function test_cancelling_an_unpaid_order_waives_the_receivable(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType());

        $this->assertSame(1000.0, (float) $customer->fresh()->current_balance);

        $cancelled = app(StitchingOrderService::class)->cancel($order, 'Customer changed plans.', $this->admin);

        $this->assertSame(ProductionStatus::Cancelled, $cancelled->production_status);
        $this->assertSame('0.00', (string) $cancelled->outstanding_balance);
        $this->assertSame('0.00', (string) $cancelled->paid_amount);
        $this->assertSame(0.0, (float) $customer->fresh()->current_balance);
        $this->assertSame('0.00', $cancelled->refundDue());

        $event = $cancelled->events()->where('type', 'cancelled')->firstOrFail();
        $this->assertSame('Customer changed plans.', $event->notes);
        $this->assertSame('1000.00', $event->meta['waived_amount']);
        $this->assertSame('0.00', $event->meta['refund_due']);
    }

    public function test_cancelling_a_partially_paid_order_keeps_its_payments(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType());

        $payment = app(StitchingPaymentService::class)->record(
            $order,
            new RecordStitchingPaymentData('400', 'cash', null, null, null, null),
            $this->admin,
        )['transaction'];

        // 1000 receivable − 400 paid.
        $this->assertSame(600.0, (float) $customer->fresh()->current_balance);

        $cancelled = app(StitchingOrderService::class)->cancel($order->fresh(), 'Fabric unavailable.', $this->admin);

        $this->assertSame('400.00', (string) $cancelled->paid_amount);
        $this->assertSame('0.00', (string) $cancelled->outstanding_balance);
        $this->assertSame('400.00', $cancelled->refundDue());

        // The customer is now in credit: the payment was not deleted.
        $this->assertSame(-400.0, (float) $customer->fresh()->current_balance);
        $this->assertNull($payment->fresh()->reversed_at);

        $event = $cancelled->events()->where('type', 'cancelled')->firstOrFail();
        $this->assertSame('400.00', $event->meta['refund_due']);
    }

    public function test_cancellation_requires_a_reason(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->expectException(ValidationException::class);
        app(StitchingOrderService::class)->cancel($order, '   ', $this->admin);
    }

    public function test_a_delivered_order_cannot_be_cancelled(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $order->forceFill(['production_status' => ProductionStatus::Delivered])->save();

        $this->expectException(ValidationException::class);
        app(StitchingOrderService::class)->cancel($order->fresh(), 'Too late.', $this->admin);
    }

    public function test_an_already_cancelled_order_cannot_be_cancelled_again(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $service = app(StitchingOrderService::class);
        $service->cancel($order, 'First reason.', $this->admin);

        $this->expectException(ValidationException::class);
        $service->cancel($order->fresh(), 'Second reason.', $this->admin);
    }

    public function test_a_cancelled_order_cannot_be_reopened_by_a_status_update(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $service = app(StitchingOrderService::class);
        $service->cancel($order, 'Customer changed plans.', $this->admin);

        $this->expectException(ValidationException::class);
        $service->updateStatus($order->fresh(), ProductionStatus::InProgress, $this->admin, 'Reopen?', override: true);
    }
}
