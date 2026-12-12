<?php

namespace Tests\Feature\Stitching;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Stitching\DTOs\CreateStitchingOrderData;
use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\Services\StitchingMeasurementService;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingPaymentService;
use App\Models\FinancialTransaction;

class StitchingPaymentHttpTest extends StitchingTestCase
{
    public function test_advance_partial_and_full_payments_over_http(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType());

        $this->pay($order->id, '200')
            ->assertRedirect();

        $this->assertSame('200.00', (string) $order->fresh()->paid_amount);
        $this->assertSame('partial', $order->fresh()->payment_status->value);

        $this->pay($order->id, '800')
            ->assertRedirect();

        $this->assertSame('1000.00', (string) $order->fresh()->paid_amount);
        $this->assertSame('0.00', (string) $order->fresh()->outstanding_balance);
        $this->assertSame('paid', $order->fresh()->payment_status->value);

        $this->pay($order->id, '1')
            ->assertSessionHasErrors('amount');
    }

    public function test_the_same_idempotency_key_records_one_payment(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->pay($order->id, '100', 'counter-1')->assertRedirect();
        $this->pay($order->id, '100', 'counter-1')->assertRedirect();

        $this->assertSame('100.00', (string) $order->fresh()->paid_amount);
        $this->assertSame(1, $this->stitchingRows($order->id)->count());
    }

    public function test_a_payment_can_be_reversed_once(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType());
        $this->pay($order->id, '400')->assertRedirect();

        $payment = $this->stitchingRows($order->id)->firstOrFail();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/payments/{$payment->id}/reverse", ['reason' => 'Wrong amount'])
            ->assertRedirect();

        $this->assertSame('0.00', (string) $order->fresh()->paid_amount);
        $this->assertSame('1000.00', (string) $order->fresh()->outstanding_balance);
        $this->assertSame(1000.0, (float) $customer->fresh()->current_balance);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/payments/{$payment->id}/reverse")
            ->assertSessionHasErrors('payment');
    }

    public function test_a_payment_cannot_be_reversed_through_another_order(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $first = $this->createOrder($customer, $type);
        $second = $this->createOrder($customer, $type);

        $this->pay($second->id, '300')->assertRedirect();
        $payment = $this->stitchingRows($second->id)->firstOrFail();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$first->id}/payments/{$payment->id}/reverse")
            ->assertNotFound();

        $this->assertNull($payment->fresh()->reversed_at);
    }

    public function test_cross_company_payment_operations_are_isolated(): void
    {
        $other = $this->company($this->organization('OTH'.uniqid()), 'OTHER');
        $this->useCompany($other);
        $foreignCustomer = $this->customer();
        $foreignType = app(StitchingMeasurementService::class)
            ->createGarmentType($other, ['name' => 'Foreign Garment']);
        $foreignField = app(StitchingMeasurementService::class)
            ->createField($foreignType, ['code' => 'chest', 'label' => 'Chest', 'unit' => 'in']);
        $foreignOrder = app(StitchingOrderService::class)->create(
            $other,
            $this->admin,
            CreateStitchingOrderData::fromArray([
                'customer_id' => $foreignCustomer->id,
                'order_date' => '2026-12-01',
                'priority' => 'standard',
                'items' => [[
                    'garment_type_id' => $foreignType->id,
                    'quantity' => 1,
                    'unit_price' => '500',
                    'measurements' => [['field_id' => $foreignField->id, 'value' => 40]],
                ]],
            ]),
        );
        app(StitchingPaymentService::class)->record(
            $foreignOrder,
            new RecordStitchingPaymentData('100', 'cash', null, null, null, null),
            $this->admin,
        );
        $foreignPayment = FinancialTransaction::forCompany($other->id)
            ->where('source_type', 'stitching_order')
            ->where('source_id', $foreignOrder->id)
            ->firstOrFail();

        $this->useCompany($this->stitchingCompany);
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/payments/{$foreignPayment->id}/reverse")
            ->assertNotFound();

        $this->assertNull($foreignPayment->fresh()->reversed_at);
    }

    public function test_unauthorized_payment_and_reversal_are_forbidden(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $this->pay($order->id, '100')->assertRedirect();
        $payment = $this->stitchingRows($order->id)->firstOrFail();

        $cashier = $this->user('salesman');
        $this->member($cashier, $this->stitchingCompany, CompanyRole::Cashier);

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/payments", ['amount' => '10', 'method' => 'cash'])
            ->assertForbidden();

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/payments/{$payment->id}/reverse")
            ->assertForbidden();
    }

    public function test_a_cancelled_order_cannot_receive_payments(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        app(StitchingOrderService::class)->cancel($order, 'Cancelled.', $this->admin);

        $this->pay($order->id, '100')->assertSessionHasErrors('amount');
    }

    public function test_full_cancellation_keeps_payments_and_refund_completes_it(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType());
        $this->pay($order->id, '400')->assertRedirect();

        app(StitchingOrderService::class)->cancel($order->fresh(), 'Customer changed plans.', $this->admin);

        $this->assertSame('400.00', $order->fresh()->refundDue());
        $this->assertSame(-400.0, (float) $customer->fresh()->current_balance);

        $payment = $this->stitchingRows($order->id)->firstOrFail();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/payments/{$payment->id}/reverse", ['reason' => 'Refunded in cash'])
            ->assertRedirect();

        $this->assertSame('0.00', $order->fresh()->refundDue());
        $this->assertSame('0.00', (string) $order->fresh()->paid_amount);
        $this->assertSame(0.0, (float) $customer->fresh()->current_balance);
        $this->assertNotNull($payment->fresh()->reversed_at);
    }

    public function test_partial_refund_reverses_one_payment_at_a_time(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType());
        $this->pay($order->id, '300')->assertRedirect();
        $this->pay($order->id, '300')->assertRedirect();

        app(StitchingOrderService::class)->cancel($order->fresh(), 'Cancelled.', $this->admin);

        $first = $this->stitchingRows($order->id)->firstOrFail();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/payments/{$first->id}/reverse")
            ->assertRedirect();

        $this->assertSame('300.00', $order->fresh()->refundDue());
        $this->assertSame(-300.0, (float) $customer->fresh()->current_balance);
    }

    private function pay(int $orderId, string $amount, ?string $key = null)
    {
        return $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$orderId}/payments", array_filter([
                'amount' => $amount,
                'method' => 'cash',
                'idempotency_key' => $key,
            ]));
    }

    private function stitchingRows(int $orderId)
    {
        return FinancialTransaction::forCompany($this->stitchingCompany->id)
            ->where('source_type', 'stitching_order')
            ->where('source_id', $orderId)
            ->orderBy('id');
    }
}
