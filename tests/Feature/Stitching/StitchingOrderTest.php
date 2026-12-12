<?php

namespace Tests\Feature\Stitching;

use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\DTOs\UpdateStitchingOrderData;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingPaymentService;
use App\Domains\Stitching\Services\StitchingSettingsService;
use Illuminate\Validation\ValidationException;

class StitchingOrderTest extends StitchingTestCase
{
    public function test_order_totals_are_computed_on_the_backend(): void
    {
        $customer = $this->customer();
        $shirt = $this->garmentType();
        $trouser = $this->garmentType(['waist' => 'Waist', 'length' => 'Trouser Length']);

        $order = $this->createOrder($customer, $shirt, [
            'items' => [
                [
                    'garment_type_id' => $shirt->id,
                    'quantity' => 2,
                    'unit_price' => '1000',
                    'additional_charges' => '100',
                    'discount_amount' => '50',
                    'measurements' => $this->measurementsFor($shirt, ['chest' => 40, 'waist' => 34, 'length' => 30]),
                ],
                [
                    'garment_type_id' => $trouser->id,
                    'quantity' => 1,
                    'unit_price' => '500',
                    'measurements' => $this->measurementsFor($trouser, ['waist' => 36, 'length' => 40]),
                ],
            ],
            'additional_charges' => '200',
            'discount' => '50',
        ]);

        $this->assertCount(2, $order->items);
        // 2 × 1000 + 100 − 50 = 2050; 1 × 500 = 500.
        $this->assertSame('2550.00', (string) $order->stitching_charges);
        // 2550 + 200 − 50.
        $this->assertSame('2700.00', (string) $order->total_amount);
        $this->assertSame('2700.00', (string) $order->outstanding_balance);
    }

    public function test_order_numbers_are_unique_and_sequential_per_company(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();

        $first = $this->createOrder($customer, $type);
        $second = $this->createOrder($customer, $type);

        $this->assertSame(1, $first->order_sequence);
        $this->assertSame(2, $second->order_sequence);
        $this->assertSame('ST-2612-0001', $first->order_number);
        $this->assertSame('ST-2612-0002', $second->order_number);
    }

    public function test_standard_and_urgent_delivery_dates_skip_non_working_days(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();

        // 2026-12-01 is a Tuesday; Sunday is the shop's day off.
        $standard = $this->createOrder($customer, $type);
        $urgent = $this->createOrder($customer, $type, ['priority' => 'urgent']);

        $this->assertSame('2026-12-07', $standard->expected_delivery_date->toDateString());
        $this->assertSame('2026-12-03', $urgent->expected_delivery_date->toDateString());
    }

    public function test_company_holidays_postpone_the_delivery_date(): void
    {
        app(StitchingSettingsService::class)->update($this->stitchingCompany, [
            'holidays' => ['2026-12-07'],
        ]);

        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->assertSame('2026-12-08', $order->expected_delivery_date->toDateString());
    }

    public function test_custom_priority_uses_the_selected_date_and_rejects_invalid_dates(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();

        $order = $this->createOrder($customer, $type, [
            'priority' => 'custom',
            'expected_delivery_date' => '2026-12-20',
        ]);

        $this->assertSame('2026-12-20', $order->expected_delivery_date->toDateString());

        try {
            $this->createOrder($customer, $type, ['priority' => 'custom']);
            $this->fail('A custom order needs a date.');
        } catch (ValidationException) {
            // expected
        }

        $this->expectException(ValidationException::class);
        $this->createOrder($customer, $type, [
            'priority' => 'custom',
            'expected_delivery_date' => '2026-11-01',
        ]);
    }

    public function test_delivery_date_override_is_recorded_in_history(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $updated = app(StitchingOrderService::class)->changeDeliveryDate(
            $order,
            '2026-12-15',
            $this->admin,
            'Customer asked to move the date.',
        );

        $this->assertSame('2026-12-15', $updated->expected_delivery_date->toDateString());

        $event = $updated->events()->where('type', 'delivery_date_changed')->firstOrFail();
        $this->assertSame('2026-12-07', $event->from_value);
        $this->assertSame('2026-12-15', $event->to_value);
        $this->assertSame('Customer asked to move the date.', $event->notes);
    }

    public function test_terms_are_snapshotted_at_creation(): void
    {
        $settings = app(StitchingSettingsService::class);
        $settings->update($this->stitchingCompany, ['default_terms' => 'Terms A']);

        $order = $this->createOrder($this->customer(), $this->garmentType());

        $settings->update($this->stitchingCompany, ['default_terms' => 'Terms B']);

        $this->assertSame('Terms A', $order->fresh()->terms_snapshot);
    }

    public function test_editing_an_order_recomputes_totals_and_contact_balance(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $order = $this->createOrder($customer, $type);

        $this->assertSame(1000.0, (float) $customer->fresh()->current_balance);

        $updated = app(StitchingOrderService::class)->update(
            $order,
            UpdateStitchingOrderData::fromArray([
                'items' => [[
                    'garment_type_id' => $type->id,
                    'quantity' => 1,
                    'unit_price' => '1500',
                    'measurements' => $this->measurementsFor($type, ['chest' => 41, 'waist' => 35, 'length' => 31]),
                ]],
            ]),
            $this->admin,
        );

        $this->assertSame('1500.00', (string) $updated->total_amount);
        $this->assertSame(1500.0, (float) $customer->fresh()->current_balance);
        $this->assertNotNull($updated->events()->where('type', 'charges_updated')->first());
        $this->assertNotNull($updated->events()->where('type', 'measurements_updated')->first());
    }

    public function test_total_cannot_drop_below_the_amount_already_paid(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $order = $this->createOrder($customer, $type);

        app(StitchingPaymentService::class)->record(
            $order,
            new RecordStitchingPaymentData('600', 'cash', null, null, null, null),
            $this->admin,
        );

        $this->expectException(ValidationException::class);

        app(StitchingOrderService::class)->update(
            $order->fresh(),
            UpdateStitchingOrderData::fromArray([
                'items' => [[
                    'garment_type_id' => $type->id,
                    'quantity' => 1,
                    'unit_price' => '500',
                    'measurements' => $this->measurementsFor($type, ['chest' => 40, 'waist' => 34, 'length' => 30]),
                ]],
            ]),
            $this->admin,
        );
    }

    public function test_stitching_charges_can_be_overridden_at_creation(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType(), [
            'stitching_charges_override' => '2500',
            'additional_charges' => '200',
            'discount' => '100',
        ]);

        $this->assertSame('2500.00', (string) $order->stitching_charges);
        $this->assertSame('2500.00', (string) $order->stitching_charges_override);
        $this->assertSame('2600.00', (string) $order->total_amount);
        $this->assertSame('2600.00', (string) $order->outstanding_balance);
        // The line itself keeps its own recorded price.
        $this->assertSame('1000.00', (string) $order->items()->first()->line_total);
    }

    public function test_a_zero_override_is_a_real_override_not_a_fallback(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType(), [
            'stitching_charges_override' => '0',
        ]);

        $this->assertSame('0.00', (string) $order->stitching_charges);
        $this->assertSame('0.00', (string) $order->stitching_charges_override);
        $this->assertSame('0.00', (string) $order->total_amount);
    }

    public function test_blank_override_keeps_the_garment_total_and_stores_null(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType(), [
            'stitching_charges_override' => '',
        ]);

        $this->assertSame('1000.00', (string) $order->stitching_charges);
        $this->assertNull($order->stitching_charges_override);
    }

    public function test_a_negative_override_is_rejected(): void
    {
        $this->expectException(ValidationException::class);

        $this->createOrder($this->customer(), $this->garmentType(), [
            'stitching_charges_override' => '-1',
        ]);
    }

    public function test_the_override_can_be_changed_or_cleared_when_editing(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $order = $this->createOrder($customer, $type);
        $service = app(StitchingOrderService::class);

        $edited = $service->update(
            $order,
            UpdateStitchingOrderData::fromArray([
                'stitching_charges_override' => '1800',
                'items' => [[
                    'garment_type_id' => $type->id,
                    'quantity' => 1,
                    'unit_price' => '1000',
                    'measurements' => $this->measurementsFor($type, ['chest' => 40, 'waist' => 34, 'length' => 30]),
                ]],
            ]),
            $this->admin,
        );

        $this->assertSame('1800.00', (string) $edited->stitching_charges);
        $this->assertSame('1800.00', (string) $edited->stitching_charges_override);

        $cleared = $service->update(
            $edited,
            UpdateStitchingOrderData::fromArray([
                'stitching_charges_override' => '',
                'items' => [[
                    'garment_type_id' => $type->id,
                    'quantity' => 1,
                    'unit_price' => '1000',
                    'measurements' => $this->measurementsFor($type, ['chest' => 40, 'waist' => 34, 'length' => 30]),
                ]],
            ]),
            $this->admin,
        );

        $this->assertSame('1000.00', (string) $cleared->stitching_charges);
        $this->assertNull($cleared->stitching_charges_override);
        $this->assertEqualsWithDelta(1000.0, (float) $customer->fresh()->current_balance, 0.001);
    }

    public function test_the_override_cannot_push_the_total_below_the_amount_paid(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $order = $this->createOrder($customer, $type);

        app(StitchingPaymentService::class)->record(
            $order,
            new RecordStitchingPaymentData('600', 'cash', null, null, null, null),
            $this->admin,
        );

        $this->expectException(ValidationException::class);

        app(StitchingOrderService::class)->update(
            $order->fresh(),
            UpdateStitchingOrderData::fromArray([
                'stitching_charges_override' => '500',
                'items' => [[
                    'garment_type_id' => $type->id,
                    'quantity' => 1,
                    'unit_price' => '1000',
                    'measurements' => $this->measurementsFor($type, ['chest' => 40, 'waist' => 34, 'length' => 30]),
                ]],
            ]),
            $this->admin,
        );
    }
}
