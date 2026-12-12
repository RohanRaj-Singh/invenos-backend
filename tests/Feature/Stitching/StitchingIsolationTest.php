<?php

namespace Tests\Feature\Stitching;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Stitching\DTOs\CreateStitchingOrderData;
use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\Services\StitchingMeasurementService;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingPaymentService;
use App\Models\FinancialTransaction;
use App\Models\StitchingMeasurementProfile;
use App\Models\StitchingOrder;
use Illuminate\Validation\ValidationException;

class StitchingIsolationTest extends StitchingTestCase
{
    public function test_orders_and_profiles_are_invisible_across_companies(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $order = $this->createOrder($customer, $type);
        $profile = app(StitchingMeasurementService::class)
            ->saveCustomerProfile($this->stitchingCompany, $customer, $type->id, 'Shirt', 'in', ['chest' => 40]);

        $other = $this->company($this->organization('OTH'.uniqid()), 'OTHER');
        app(CompanyContext::class)->set($other, collect([$other]), CompanyRole::Admin);

        $this->assertNull(StitchingOrder::query()->find($order->id));
        $this->assertNull(StitchingMeasurementProfile::query()->find($profile->id));
        $this->assertNotNull(StitchingOrder::forCompany($this->stitchingCompany->id)->find($order->id));
    }

    public function test_a_garment_type_from_another_company_cannot_be_ordered(): void
    {
        $foreignType = $this->garmentType();

        $other = $this->company($this->organization('OTH'.uniqid()), 'OTHER');
        app(CompanyContext::class)->set($other, collect([$other]), CompanyRole::Admin);
        $customer = $this->customer();

        $payload = [
            'customer_id' => $customer->id,
            'order_date' => '2026-12-01',
            'priority' => 'standard',
            'items' => [[
                'garment_type_id' => $foreignType->id,
                'quantity' => 1,
                'unit_price' => '500',
            ]],
        ];

        $this->expectException(ValidationException::class);
        app(StitchingOrderService::class)->create(
            $other,
            $this->admin,
            CreateStitchingOrderData::fromArray($payload),
        );
    }

    public function test_a_measurement_profile_from_another_company_is_rejected(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $foreignProfile = app(StitchingMeasurementService::class)
            ->saveCustomerProfile($this->stitchingCompany, $customer, $type->id, 'Shirt', 'in', ['chest' => 40]);

        $other = $this->company($this->organization('OTH'.uniqid()), 'OTHER');
        app(CompanyContext::class)->set($other, collect([$other]), CompanyRole::Admin);
        $otherCustomer = $this->customer();
        $otherType = $this->garmentType();

        $payload = [
            'customer_id' => $otherCustomer->id,
            'order_date' => '2026-12-01',
            'priority' => 'standard',
            'items' => [[
                'garment_type_id' => $otherType->id,
                'quantity' => 1,
                'unit_price' => '500',
                'measurement_profile_id' => $foreignProfile->id,
                'measurements' => $this->measurementsFor($otherType, ['chest' => 40]),
            ]],
        ];

        $this->expectException(ValidationException::class);
        app(StitchingOrderService::class)->create(
            $other,
            $this->admin,
            CreateStitchingOrderData::fromArray($payload),
        );
    }

    public function test_payments_follow_the_order_company(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $payment = app(StitchingPaymentService::class)->record(
            $order,
            new RecordStitchingPaymentData('100', 'cash', null, null, null, null),
            $this->admin,
        )['transaction'];

        $this->assertSame($this->stitchingCompany->id, $payment->company_id);

        $other = $this->company($this->organization('OTH'.uniqid()), 'OTHER');
        app(CompanyContext::class)->set($other, collect([$other]), CompanyRole::Admin);

        $this->assertNull(FinancialTransaction::query()->find($payment->id));
        $this->assertNotNull(FinancialTransaction::forCompany($this->stitchingCompany->id)->find($payment->id));
    }
}
