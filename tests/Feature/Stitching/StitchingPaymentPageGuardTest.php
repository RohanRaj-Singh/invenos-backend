<?php

namespace Tests\Feature\Stitching;

use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\Services\StitchingPaymentService;

class StitchingPaymentPageGuardTest extends StitchingTestCase
{
    public function test_generic_payments_page_refuses_to_reverse_stitching_payments(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $payment = app(StitchingPaymentService::class)->record(
            $order,
            new RecordStitchingPaymentData('400', 'cash', null, null, null, null),
            $this->admin,
        )['transaction'];

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->delete("/payments/{$payment->id}")
            ->assertStatus(422);

        $this->assertNull($payment->fresh()->reversed_at);
        $this->assertSame('400.00', (string) $order->fresh()->paid_amount);
    }
}
