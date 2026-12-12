<?php

namespace Tests\Feature\Stitching;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Company\Services\CompanyCapabilityService;
use App\Domains\Stitching\DTOs\CreateStitchingOrderData;
use App\Domains\Stitching\Services\StitchingMeasurementService;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Models\StitchingGarmentType;
use App\Models\StitchingMeasurementProfile;
use App\Models\StitchingOrder;
use Inertia\Testing\AssertableInertia as Assert;

class StitchingHttpTest extends StitchingTestCase
{
    public function test_dashboard_renders_real_metrics(): void
    {
        $this->createOrder($this->customer(), $this->garmentType());

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('stitching/Dashboard')
                ->where('stats.active', 1)
                ->where('stats.received_today', 1)
                ->where('stats.awaiting_tailor', 1)
                ->where('stats.overdue', 1)
                ->has('recentOrders', 1)
            );
    }

    public function test_orders_index_filters_by_status_and_search(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $first = $this->createOrder($customer, $type);
        $second = $this->createOrder($customer, $type);

        app(StitchingOrderService::class)->cancel($second, 'Cancelled for the test.', $this->admin);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/orders?status=received')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('stitching/Orders/Index')
                ->has('orders', 1)
                ->where('orders.0.order_number', $first->order_number)
            );

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/orders?search='.urlencode($second->order_number))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('orders', 1)
                ->where('orders.0.id', $second->id)
            );
    }

    public function test_order_can_be_created_over_http_with_an_advance(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();

        $payload = $this->orderPayload($customer, $type, [
            'advance_amount' => '100',
            'advance_method' => 'cash',
        ]);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post('/stitching/orders', $payload)
            ->assertRedirect();

        $order = StitchingOrder::latest('id')->firstOrFail();

        $this->assertSame('100.00', (string) $order->paid_amount);
        $this->assertSame('900.00', (string) $order->outstanding_balance);
        $this->assertSame(1, $order->items()->count());

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get("/stitching/orders/{$order->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('stitching/Orders/Show')
                ->where('order.order_number', $order->order_number)
            );
    }

    public function test_order_creation_validates_input(): void
    {
        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post('/stitching/orders', [])
            ->assertSessionHasErrors(['customer_id', 'order_date', 'priority', 'items']);
    }

    public function test_stitching_charges_override_is_accepted_over_http(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();

        $payload = $this->orderPayload($customer, $type, [
            'stitching_charges_override' => '1750.50',
            'advance_method' => 'cash',
        ]);

        $response = $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post('/stitching/orders', $payload);

        $response->assertSessionHasNoErrors();
        $response->assertRedirect();

        $order = StitchingOrder::latest('id')->firstOrFail();

        $this->assertSame('1750.50', (string) $order->stitching_charges);
        $this->assertSame('1750.50', (string) $order->stitching_charges_override);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post('/stitching/orders', $this->orderPayload($customer, $type, [
                'stitching_charges_override' => '-5',
                'advance_method' => 'cash',
            ]))
            ->assertSessionHasErrors('stitching_charges_override');
    }

    public function test_order_create_page_lists_garment_types(): void
    {
        $this->garmentType();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/orders/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('stitching/Orders/Create')
                ->has('garmentTypes', 1)
                ->has('priorities', 3)
            );
    }

    public function test_order_can_be_edited_and_updated_over_http(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $order = $this->createOrder($customer, $type);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get("/stitching/orders/{$order->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('stitching/Orders/Edit')
                ->where('order.order_number', $order->order_number)
                ->has('order.items', 1)
            );

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->put("/stitching/orders/{$order->id}", [
                'additional_charges' => '50',
                'discount' => '0',
                'items' => [[
                    'garment_type_id' => $type->id,
                    'quantity' => 1,
                    'unit_price' => '1200',
                    'measurements' => $this->measurementsFor($type, ['chest' => 40, 'waist' => 34, 'length' => 30]),
                ]],
            ])
            ->assertRedirect();

        $this->assertSame('1250.00', (string) $order->fresh()->total_amount);
    }

    public function test_another_companys_order_is_not_found(): void
    {
        $other = $this->company($this->organization('OTH'.uniqid()), 'OTHER');
        $this->useCompany($other);
        $foreignCustomer = $this->customer();
        $foreignType = app(StitchingMeasurementService::class)->createGarmentType($other, ['name' => 'Foreign Garment']);
        $foreignField = app(StitchingMeasurementService::class)->createField($foreignType, [
            'code' => 'chest', 'label' => 'Chest', 'unit' => 'in',
        ]);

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

        $this->useCompany($this->stitchingCompany);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get("/stitching/orders/{$foreignOrder->id}")
            ->assertNotFound();
    }

    public function test_customer_lookup_returns_only_company_customers(): void
    {
        $this->customer(['name' => 'Visible Customer']);

        $other = $this->company($this->organization('OTH'.uniqid()), 'OTHER');
        $this->useCompany($other);
        $this->customer(['name' => 'Hidden Customer']);
        $this->useCompany($this->stitchingCompany);

        $response = $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->getJson('/stitching/customers/lookup?q=Customer')
            ->assertOk();

        $names = array_column($response->json('customers'), 'name');

        $this->assertContains('Visible Customer', $names);
        $this->assertNotContains('Hidden Customer', $names);
    }

    public function test_measurement_profile_lookup_and_crud_over_http(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();

        $payload = [
            'contact_id' => $customer->id,
            'garment_type_id' => $type->id,
            'name' => 'Regular shirt',
            'unit' => 'in',
            'measurements' => ['chest' => 40, 'waist' => 34, 'length' => 30],
        ];

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post('/stitching/measurement-profiles', $payload)
            ->assertRedirect();

        $profile = StitchingMeasurementProfile::latest('id')->firstOrFail();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->getJson("/stitching/measurement-profiles/lookup?contact_id={$customer->id}")
            ->assertOk()
            ->assertJsonPath('profiles.0.id', $profile->id)
            ->assertJsonPath('profiles.0.measurements.chest', '40');

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->put("/stitching/measurement-profiles/{$profile->id}", [
                'name' => 'Formal shirt',
                'unit' => 'in',
                'measurements' => ['chest' => 41, 'waist' => 35, 'length' => 30],
            ])
            ->assertRedirect();

        $this->assertSame('Formal shirt', $profile->fresh()->name);
        $this->assertSame('41', $profile->fresh()->measurements['chest']);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->delete("/stitching/measurement-profiles/{$profile->id}")
            ->assertRedirect();

        $this->assertDatabaseMissing('stitching_measurement_profiles', ['id' => $profile->id]);
    }

    public function test_measurement_profiles_page_renders(): void
    {
        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/measurement-profiles')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('stitching/Measurements/Index'));
    }

    public function test_garment_types_and_fields_can_be_managed_over_http(): void
    {
        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/garment-types')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('stitching/GarmentTypes/Index'));

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post('/stitching/garment-types', ['name' => 'Sherwani'])
            ->assertRedirect();

        $type = StitchingGarmentType::where('name', 'Sherwani')->firstOrFail();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->put("/stitching/garment-types/{$type->id}", ['name' => 'Sherwani Deluxe'])
            ->assertRedirect();

        $this->assertSame('Sherwani Deluxe', $type->fresh()->name);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/garment-types/{$type->id}/fields", [
                'code' => 'chest',
                'label' => 'Chest',
                'unit' => 'in',
            ])
            ->assertRedirect();

        $field = $type->measurementFields()->where('code', 'chest')->firstOrFail();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->put("/stitching/garment-types/{$type->id}/fields/{$field->id}", [
                'label' => 'Upper Chest',
                'unit' => 'in',
            ])
            ->assertRedirect();

        $this->assertSame('Upper Chest', $field->fresh()->label);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->put("/stitching/garment-types/{$type->id}/fields/{$field->id}", [
                'code' => 'bust',
                'label' => 'Upper Chest',
                'unit' => 'in',
            ])
            ->assertSessionHasErrors('code');

        $this->assertSame('chest', $field->fresh()->code);
    }

    public function test_cashier_cannot_reach_stitching_management_routes(): void
    {
        $cashier = $this->user('salesman');
        $this->member($cashier, $this->stitchingCompany, CompanyRole::Cashier);

        foreach ([
            '/stitching',
            '/stitching/orders',
            '/stitching/orders/create',
            '/stitching/measurement-profiles',
            '/stitching/garment-types',
        ] as $path) {
            $this->actingInCompany($cashier, $this->stitchingCompany)
                ->get($path)
                ->assertForbidden();
        }
    }

    public function test_disabled_capability_hides_the_module(): void
    {
        app(CompanyCapabilityService::class)->setEnabled($this->stitchingCompany, 'stitching.core', false);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching')
            ->assertNotFound();
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get('/stitching')->assertRedirect('/login');
    }
}
