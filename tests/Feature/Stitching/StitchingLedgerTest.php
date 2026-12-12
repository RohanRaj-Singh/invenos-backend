<?php

namespace Tests\Feature\Stitching;

use App\Domains\Ledger\PartyLedgerService;
use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingPaymentService;

class StitchingLedgerTest extends StitchingTestCase
{
    public function test_stitching_receivable_and_payment_appear_in_the_customer_statement(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType());
        app(StitchingPaymentService::class)->record(
            $order,
            new RecordStitchingPaymentData('400', 'cash', null, null, null, null),
            $this->admin,
        );

        $statement = app(PartyLedgerService::class)
            ->statement($customer->fresh(), '2026-12-01', '2026-12-31', 'customer');

        $stitching = collect($statement['rows'])->firstWhere('type', 'Stitching');

        $this->assertNotNull($stitching);
        $this->assertSame(1000.0, $stitching['debit']);
        $this->assertSame(400.0, $statement['summary']['total_credit']);
        $this->assertSame(600.0, $statement['summary']['closing_balance']);
        $this->assertSame(600.0, (float) $customer->fresh()->current_balance);
    }

    public function test_cancelled_order_is_excluded_but_its_payments_remain(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType());
        app(StitchingPaymentService::class)->record(
            $order,
            new RecordStitchingPaymentData('400', 'cash', null, null, null, null),
            $this->admin,
        );
        app(StitchingOrderService::class)->cancel($order->fresh(), 'Cancelled.', $this->admin);

        $statement = app(PartyLedgerService::class)
            ->statement($customer->fresh(), '2026-12-01', '2026-12-31', 'customer');

        $this->assertNull(collect($statement['rows'])->firstWhere('type', 'Stitching'));
        $this->assertSame(400.0, $statement['summary']['total_credit']);
        $this->assertSame(-400.0, $statement['summary']['closing_balance']);
        $this->assertSame(-400.0, (float) $customer->fresh()->current_balance);
    }

    public function test_reversal_offsets_the_original_payment_in_the_statement(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType());
        $service = app(StitchingPaymentService::class);
        $payment = $service->record(
            $order,
            new RecordStitchingPaymentData('400', 'cash', null, null, null, null),
            $this->admin,
        )['transaction'];
        $service->reverse($payment->id, $this->admin, 'Wrong amount.');

        $statement = app(PartyLedgerService::class)
            ->statement($customer->fresh(), '2026-12-01', '2026-12-31', 'customer');

        $this->assertSame(1400.0, $statement['summary']['total_debit']);
        $this->assertSame(400.0, $statement['summary']['total_credit']);
        $this->assertSame(1000.0, $statement['summary']['closing_balance']);
        $this->assertSame(1000.0, (float) $customer->fresh()->current_balance);
    }
}
