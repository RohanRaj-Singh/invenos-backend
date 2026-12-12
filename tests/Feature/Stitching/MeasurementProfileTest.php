<?php

namespace Tests\Feature\Stitching;

use App\Domains\Stitching\Services\StitchingMeasurementService;
use App\Models\StitchingMeasurementProfile;
use Illuminate\Validation\ValidationException;

class MeasurementProfileTest extends StitchingTestCase
{
    public function test_a_customer_can_have_multiple_profiles(): void
    {
        $customer = $this->customer();
        $shirt = $this->garmentType();
        $trouser = $this->garmentType(['waist' => 'Waist', 'length' => 'Trouser Length']);
        $service = app(StitchingMeasurementService::class);

        $service->saveCustomerProfile($this->stitchingCompany, $customer, $shirt->id, 'Regular shirt', 'in', [
            'chest' => 40, 'waist' => 34, 'length' => 30,
        ]);
        $service->saveCustomerProfile($this->stitchingCompany, $customer, $trouser->id, 'Trouser', 'in', [
            'waist' => 34, 'length' => 40,
        ]);

        $this->assertSame(2, StitchingMeasurementProfile::where('contact_id', $customer->id)->count());
    }

    public function test_profile_values_are_normalised_and_unknown_codes_rejected(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $service = app(StitchingMeasurementService::class);

        $profile = $service->saveCustomerProfile($this->stitchingCompany, $customer, $type->id, 'Shirt', 'in', [
            'chest' => '40.50', 'waist' => 34,
        ]);

        $this->assertSame('40.5', $profile->measurements['chest']);

        $this->expectException(ValidationException::class);
        $service->saveCustomerProfile($this->stitchingCompany, $customer, $type->id, 'Bad', 'in', [
            'sleeve' => 25,
        ]);
    }

    public function test_prefill_returns_profile_values_with_field_metadata(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $service = app(StitchingMeasurementService::class);
        $profile = $service->saveCustomerProfile($this->stitchingCompany, $customer, $type->id, 'Shirt', 'in', [
            'chest' => 40, 'waist' => 34,
        ]);

        $prefill = $service->prefillFromProfile($type, $profile);

        $this->assertSame(['chest', 'waist'], array_column($prefill, 'code'));
        $this->assertSame('Chest', $prefill[0]['label']);
        $this->assertSame('in', $prefill[0]['unit']);
        $this->assertSame('40', $prefill[0]['value']);
        $this->assertArrayHasKey('field_id', $prefill[0]);
    }

    public function test_editing_order_measurements_never_changes_the_saved_profile(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $service = app(StitchingMeasurementService::class);
        $profile = $service->saveCustomerProfile($this->stitchingCompany, $customer, $type->id, 'Shirt', 'in', [
            'chest' => 40, 'waist' => 34, 'length' => 30,
        ]);

        $order = $this->createOrder($customer, $type, [
            'items' => [[
                'garment_type_id' => $type->id,
                'quantity' => 1,
                'unit_price' => '1000',
                'measurement_profile_id' => $profile->id,
                'measurements' => $this->measurementsFor($type, ['chest' => 42, 'waist' => 36, 'length' => 31]),
            ]],
        ]);

        $this->assertSame('40', $profile->fresh()->measurements['chest']);

        $snapshot = $order->items()->first()->measurements;
        $chest = collect($snapshot)->firstWhere('code', 'chest');
        $this->assertSame('42', $chest['value']);
    }

    public function test_profile_is_updated_only_through_the_explicit_action(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $service = app(StitchingMeasurementService::class);
        $profile = $service->saveCustomerProfile($this->stitchingCompany, $customer, $type->id, 'Shirt', 'in', [
            'chest' => 40, 'waist' => 34, 'length' => 30,
        ]);

        $order = $this->createOrder($customer, $type, [
            'items' => [[
                'garment_type_id' => $type->id,
                'quantity' => 1,
                'unit_price' => '1000',
                'measurements' => $this->measurementsFor($type, ['chest' => 42, 'waist' => 36, 'length' => 31]),
            ]],
        ]);

        $service->updateProfileFromSnapshot($profile, $order->items()->first()->measurements);

        $this->assertSame('42', $profile->fresh()->measurements['chest']);
        $this->assertSame('36', $profile->fresh()->measurements['waist']);
    }

    public function test_measurement_codes_are_stable_and_definition_changes_do_not_rewrite_orders(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $order = $this->createOrder($customer, $type);
        $service = app(StitchingMeasurementService::class);
        $chest = $type->measurementFields()->where('code', 'chest')->firstOrFail();

        try {
            $service->updateField($chest, ['code' => 'bust']);
            $this->fail('Changing a measurement code must be rejected.');
        } catch (ValidationException) {
            // expected
        }

        $service->updateField($chest, ['label' => 'Upper Chest', 'unit' => 'cm']);

        $snapshot = collect($order->items()->first()->fresh()->measurements)->firstWhere('code', 'chest');
        $this->assertSame('Chest', $snapshot['label']);
        $this->assertSame('in', $snapshot['unit']);
        $this->assertSame('chest', $snapshot['code']);
    }

    public function test_deactivated_field_remains_in_history_but_is_not_offered(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $service = app(StitchingMeasurementService::class);
        $profile = $service->saveCustomerProfile($this->stitchingCompany, $customer, $type->id, 'Shirt', 'in', [
            'chest' => 40, 'waist' => 34, 'length' => 30,
        ]);
        $order = $this->createOrder($customer, $type);

        $chest = $type->measurementFields()->where('code', 'chest')->firstOrFail();
        $service->updateField($chest, ['is_active' => false]);

        $snapshot = collect($order->items()->first()->fresh()->measurements)->firstWhere('code', 'chest');
        $this->assertSame('40', $snapshot['value']);
        $this->assertNotContains('chest', array_column($service->prefillFromProfile($type, $profile), 'code'));
    }

    public function test_profile_used_by_an_order_cannot_be_deleted(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $service = app(StitchingMeasurementService::class);
        $profile = $service->saveCustomerProfile($this->stitchingCompany, $customer, $type->id, 'Shirt', 'in', [
            'chest' => 40, 'waist' => 34, 'length' => 30,
        ]);

        $this->createOrder($customer, $type, [
            'items' => [[
                'garment_type_id' => $type->id,
                'quantity' => 1,
                'unit_price' => '1000',
                'measurement_profile_id' => $profile->id,
                'measurements' => $this->measurementsFor($type, ['chest' => 40, 'waist' => 34, 'length' => 30]),
            ]],
        ]);

        try {
            $service->deleteCustomerProfile($profile);
            $this->fail('A profile referenced by an order must not be deleted.');
        } catch (ValidationException) {
            // expected
        }

        $unused = $service->saveCustomerProfile($this->stitchingCompany, $customer, $type->id, 'Unused', 'in', []);
        $service->deleteCustomerProfile($unused);

        $this->assertDatabaseMissing('stitching_measurement_profiles', ['id' => $unused->id]);
    }
}
