<?php

namespace Tests\Feature\Stitching;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Stitching\DTOs\CreateStitchingOrderData;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingSettingsService;
use Inertia\Testing\AssertableInertia as Assert;

class StitchingSettingsTest extends StitchingTestCase
{
    public function test_settings_page_renders_company_values(): void
    {
        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/settings')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('stitching/Settings')
                ->where('settings.order_prefix', 'ST')
                ->where('settings.standard_working_days', 5)
                ->has('weekdays', 7)
                ->has('units', 3)
            );
    }

    public function test_settings_update_is_company_specific(): void
    {
        $other = $this->company($this->organization('OTH'.uniqid()), 'OTHER');

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->put('/stitching/settings', ['settings' => $this->validSettings([
                'order_prefix' => 'TAILOR',
                'standard_working_days' => 7,
                'default_unit' => 'cm',
                'default_stitching_charge' => '250.50',
                'default_terms' => 'No returns after 14 days.',
            ])])
            ->assertRedirect();

        $settings = app(StitchingSettingsService::class);
        $this->assertSame('TAILOR', $settings->orderPrefix($this->stitchingCompany));
        $this->assertSame(7, $settings->standardWorkingDays($this->stitchingCompany));
        $this->assertSame('cm', $settings->defaultUnit($this->stitchingCompany));
        $this->assertSame('250.50', $settings->defaultStitchingCharge($this->stitchingCompany));
        $this->assertSame('No returns after 14 days.', $settings->defaultTerms($this->stitchingCompany));

        // Another company keeps the shared defaults.
        $this->assertSame('ST', $settings->orderPrefix($other));
        $this->assertSame(5, $settings->standardWorkingDays($other));
        $this->assertSame('in', $settings->defaultUnit($other));
    }

    public function test_settings_are_validated(): void
    {
        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->put('/stitching/settings', ['settings' => $this->validSettings(['working_days' => []])])
            ->assertSessionHasErrors('settings.working_days');

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->put('/stitching/settings', ['settings' => $this->validSettings(['default_unit' => 'furlong'])])
            ->assertSessionHasErrors('settings.default_unit');

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->put('/stitching/settings', ['settings' => $this->validSettings(['holidays' => ['not-a-date']])])
            ->assertSessionHasErrors('settings.holidays.0');

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->put('/stitching/settings', ['settings' => $this->validSettings(['standard_working_days' => 0])])
            ->assertSessionHasErrors('settings.standard_working_days');
    }

    public function test_delivery_dates_use_the_saved_company_calendar(): void
    {
        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->put('/stitching/settings', ['settings' => $this->validSettings([
                'working_days' => [1, 2, 3, 4, 5],
                'holidays' => ['2026-12-14'],
                'standard_working_days' => 3,
            ])])
            ->assertRedirect();

        // Fri 11 Dec 2026: weekend skipped, Mon 14 is a holiday, so
        // Tue 15 (1), Wed 16 (2), Thu 17 (3).
        $order = $this->createOrder($this->customer(), $this->garmentType(), [
            'order_date' => '2026-12-11',
        ]);

        $this->assertSame('2026-12-17', $order->expected_delivery_date->toDateString());
    }

    public function test_changing_terms_does_not_rewrite_existing_orders(): void
    {
        $settings = app(StitchingSettingsService::class);
        $settings->update($this->stitchingCompany, ['default_terms' => 'Terms A']);

        $customer = $this->customer();
        $type = $this->garmentType();
        $old = $this->createOrder($customer, $type);

        $settings->update($this->stitchingCompany, ['default_terms' => 'Terms B']);
        $new = $this->createOrder($customer, $type);

        $this->assertSame('Terms A', $old->fresh()->terms_snapshot);
        $this->assertSame('Terms B', $new->terms_snapshot);
    }

    public function test_order_prefix_applies_to_new_orders_only(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $first = $this->createOrder($customer, $type);

        app(StitchingSettingsService::class)->update($this->stitchingCompany, ['order_prefix' => 'TLR']);
        $second = $this->createOrder($customer, $type);

        $this->assertSame('ST-2612-0001', $first->order_number);
        $this->assertSame('TLR-2612-0002', $second->order_number);
    }

    public function test_cashier_cannot_manage_settings(): void
    {
        $cashier = $this->user('salesman');
        $this->member($cashier, $this->stitchingCompany, CompanyRole::Cashier);

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->get('/stitching/settings')
            ->assertForbidden();

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->put('/stitching/settings', ['settings' => $this->validSettings()])
            ->assertForbidden();
    }

    public function test_order_service_reads_the_saved_calendar(): void
    {
        app(StitchingSettingsService::class)->update($this->stitchingCompany, [
            'working_days' => [1, 2, 3, 4, 5, 6, 7],
            'holidays' => [],
            'standard_working_days' => 2,
        ]);

        $order = app(StitchingOrderService::class)->create(
            $this->stitchingCompany,
            $this->admin,
            CreateStitchingOrderData::fromArray([
                'customer_id' => $this->customer()->id,
                'order_date' => '2026-12-11',
                'priority' => 'standard',
                'items' => [[
                    'garment_type_id' => $this->garmentType()->id,
                    'quantity' => 1,
                    'unit_price' => '100',
                ]],
            ]),
        );

        // A seven-day week has no skips: Fri 11 + 2 = Sun 13.
        $this->assertSame('2026-12-13', $order->expected_delivery_date->toDateString());
    }

    private function validSettings(array $overrides = []): array
    {
        return array_merge([
            'order_prefix' => 'ST',
            'standard_working_days' => 5,
            'urgent_working_days' => 2,
            'working_days' => [1, 2, 3, 4, 5, 6],
            'holidays' => [],
            'default_unit' => 'in',
            'default_stitching_charge' => '0',
            'default_terms' => '',
        ], $overrides);
    }
}
