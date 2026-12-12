<?php

namespace Tests\Feature\Stitching;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\DTOs\UpdateStitchingOrderData;
use App\Domains\Stitching\Services\StitchingMeasurementService;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingPaymentService;
use App\Models\FinancialTransaction;
use Illuminate\Validation\ValidationException;

class StitchingEditSafetyTest extends StitchingTestCase
{
    public function test_editing_measurements_changes_neither_the_profile_nor_financial_records(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $measurementService = app(StitchingMeasurementService::class);
        $profile = $measurementService->saveCustomerProfile($this->stitchingCompany, $customer, $type->id, 'Shirt', 'in', [
            'chest' => 40, 'waist' => 34, 'length' => 30,
        ]);

        $order = $this->createOrder($customer, $type, [
            'items' => [[
                'garment_type_id' => $type->id,
                'quantity' => 1,
                'unit_price' => '1000',
                'measurement_profile_id' => $profile->id,
                'measurements' => $this->measurementsFor($type, ['chest' => 40, 'waist' => 34, 'length' => 30]),
            ]],
        ]);

        app(StitchingPaymentService::class)->record(
            $order,
            new RecordStitchingPaymentData('300', 'cash', null, null, null, null),
            $this->admin,
        );

        $ledgerBefore = FinancialTransaction::forCompany($this->stitchingCompany->id)
            ->orderBy('id')
            ->get(['id', 'amount', 'type', 'direction'])
            ->toArray();

        app(StitchingOrderService::class)->update(
            $order->fresh(),
            UpdateStitchingOrderData::fromArray([
                'items' => [[
                    'garment_type_id' => $type->id,
                    'quantity' => 1,
                    'unit_price' => '1000',
                    'measurements' => $this->measurementsFor($type, ['chest' => 42, 'waist' => 36, 'length' => 31]),
                ]],
            ]),
            $this->admin,
        );

        $this->assertSame('40', $profile->fresh()->measurements['chest']);

        $ledgerAfter = FinancialTransaction::forCompany($this->stitchingCompany->id)
            ->orderBy('id')
            ->get(['id', 'amount', 'type', 'direction'])
            ->toArray();

        $this->assertSame($ledgerBefore, $ledgerAfter);
        $this->assertSame('300.00', (string) $order->fresh()->paid_amount);

        $event = $order->fresh()->events()->where('type', 'measurements_updated')->firstOrFail();
        $previousChest = collect($event->meta['previous'])->flatten(1)->firstWhere('code', 'chest');
        $this->assertSame('40', $previousChest['value']);
    }

    public function test_editing_charges_moves_the_contact_balance_by_the_delta_only(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $order = $this->createOrder($customer, $type);

        app(StitchingPaymentService::class)->record(
            $order,
            new RecordStitchingPaymentData('300', 'cash', null, null, null, null),
            $this->admin,
        );

        $this->assertSame(700.0, (float) $customer->fresh()->current_balance);
        $payments = FinancialTransaction::where('source_type', 'stitching_order')->count();

        app(StitchingOrderService::class)->update(
            $order->fresh(),
            UpdateStitchingOrderData::fromArray([
                'items' => [[
                    'garment_type_id' => $type->id,
                    'quantity' => 1,
                    'unit_price' => '1200',
                    'measurements' => $this->measurementsFor($type, ['chest' => 40, 'waist' => 34, 'length' => 30]),
                ]],
            ]),
            $this->admin,
        );

        $this->assertSame(900.0, (float) $customer->fresh()->current_balance);
        $this->assertSame('300.00', (string) $order->fresh()->paid_amount);
        $this->assertSame('900.00', (string) $order->fresh()->outstanding_balance);
        $this->assertSame($payments, FinancialTransaction::where('source_type', 'stitching_order')->count());
    }

    public function test_inactive_garment_item_survives_editing_the_rest_of_the_order(): void
    {
        $customer = $this->customer();
        $shirt = $this->garmentType();
        $waistcoat = $this->garmentType(['chest' => 'Chest', 'length' => 'Length']);

        $order = $this->createOrder($customer, $shirt, [
            'items' => [
                [
                    'garment_type_id' => $shirt->id,
                    'quantity' => 1,
                    'unit_price' => '1000',
                    'measurements' => $this->measurementsFor($shirt, ['chest' => 40, 'waist' => 34, 'length' => 30]),
                ],
                [
                    'garment_type_id' => $waistcoat->id,
                    'quantity' => 1,
                    'unit_price' => '800',
                    'measurements' => $this->measurementsFor($waistcoat, ['chest' => 38, 'length' => 24]),
                ],
            ],
        ]);

        $waistcoatItem = $order->items()->where('garment_type_id', $waistcoat->id)->firstOrFail();
        $snapshot = $waistcoatItem->measurements;

        app(StitchingMeasurementService::class)->updateGarmentType($waistcoat, ['is_active' => false]);

        app(StitchingOrderService::class)->update(
            $order->fresh(),
            UpdateStitchingOrderData::fromArray([
                'items' => [
                    [
                        'garment_type_id' => $shirt->id,
                        'quantity' => 1,
                        'unit_price' => '1100',
                        'measurements' => $this->measurementsFor($shirt, ['chest' => 40, 'waist' => 34, 'length' => 30]),
                    ],
                    [
                        'garment_type_id' => $waistcoat->id,
                        'quantity' => 1,
                        'unit_price' => '0',
                        'measurements' => [],
                    ],
                ],
            ]),
            $this->admin,
        );

        $preserved = $waistcoatItem->fresh();
        $this->assertNotNull($preserved);
        $this->assertSame($snapshot, $preserved->measurements);
        $this->assertSame('1900.00', (string) $order->fresh()->total_amount);
    }

    public function test_an_inactive_garment_type_cannot_be_added_as_a_new_item(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $order = $this->createOrder($customer, $type);

        $other = $this->garmentType(['chest' => 'Chest']);
        app(StitchingMeasurementService::class)->updateGarmentType($other, ['is_active' => false]);

        $this->expectException(ValidationException::class);

        app(StitchingOrderService::class)->update(
            $order->fresh(),
            UpdateStitchingOrderData::fromArray([
                'items' => [[
                    'garment_type_id' => $other->id,
                    'quantity' => 1,
                    'unit_price' => '500',
                    'measurements' => [],
                ]],
            ]),
            $this->admin,
        );
    }

    public function test_lookup_endpoints_follow_operational_permissions_not_only_view(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        app(StitchingMeasurementService::class)->saveCustomerProfile(
            $this->stitchingCompany, $customer, $type->id, 'Shirt', 'in', ['chest' => 40],
        );

        $cashier = $this->user('salesman');
        $this->member($cashier, $this->stitchingCompany, CompanyRole::Cashier);

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->getJson("/stitching/customers/lookup?q={$customer->name}")
            ->assertForbidden();

        $cashier->companies()->updateExistingPivot($this->stitchingCompany->id, [
            'permission_overrides' => json_encode(['stitching.manage_measurements' => true]),
        ]);

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->getJson("/stitching/customers/lookup?q={$customer->name}")
            ->assertOk();
        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->getJson("/stitching/measurement-profiles/lookup?contact_id={$customer->id}")
            ->assertOk();
        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->get('/stitching/orders')
            ->assertForbidden();

        $creator = $this->user('salesman');
        $this->member($creator, $this->stitchingCompany, CompanyRole::Cashier);
        $creator->companies()->updateExistingPivot($this->stitchingCompany->id, [
            'permission_overrides' => json_encode(['stitching.create' => true]),
        ]);

        $this->actingInCompany($creator, $this->stitchingCompany)
            ->getJson("/stitching/measurement-profiles/lookup?contact_id={$customer->id}")
            ->assertOk();
    }
}
