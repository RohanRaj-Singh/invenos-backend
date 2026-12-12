<?php

namespace Tests\Feature\Stitching;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Company\Services\CompanyCapabilityService;
use App\Domains\Stitching\GarmentCatalog;
use App\Domains\Stitching\Services\GarmentCatalogService;
use App\Domains\Stitching\Services\StitchingMeasurementService;
use App\Models\StitchingGarmentType;
use App\Models\StitchingMeasurementField;
use App\Models\StitchingOrder;
use Inertia\Testing\AssertableInertia as Assert;

class GarmentCatalogInstallationTest extends StitchingTestCase
{
    public function test_individual_template_creates_type_and_ordered_optional_fields(): void
    {
        $outcome = app(GarmentCatalogService::class)->install($this->stitchingCompany, 'shalwar_kameez');

        $this->assertSame('installed', $outcome['status']);

        $type = StitchingGarmentType::where('catalog_key', 'shalwar_kameez')->firstOrFail();
        $fields = $type->measurementFields()->get();

        $this->assertSame('Shalwar Kameez', $type->name);
        $this->assertSame('shalwar_kameez', $type->code);
        $this->assertSame(
            ['chest', 'waist', 'hip', 'shoulder', 'kameez_length', 'sleeve_length', 'neck', 'armhole', 'shalwar_length', 'thigh', 'knee', 'bottom'],
            $fields->pluck('code')->all(),
        );
        $this->assertSame(range(0, $fields->count() - 1), $fields->pluck('sort_order')->all());
        $this->assertSame('Chest', $fields->first()->label);
        $this->assertSame('in', $fields->first()->unit);
        $this->assertNotNull($fields->first()->help_text);
        $this->assertTrue($fields->every(fn ($field) => $field->is_required === false));
        $this->assertTrue($fields->every(fn ($field) => $field->is_active === true));
    }

    public function test_installing_the_same_template_twice_is_idempotent(): void
    {
        $service = app(GarmentCatalogService::class);
        $service->install($this->stitchingCompany, 'waistcoat');
        $second = $service->install($this->stitchingCompany, 'waistcoat');

        $this->assertSame('already_installed', $second['status']);
        $this->assertSame(1, StitchingGarmentType::where('catalog_key', 'waistcoat')->count());
        $this->assertSame(5, StitchingGarmentType::where('catalog_key', 'waistcoat')->first()->measurementFields()->count());
    }

    public function test_installing_the_full_catalog_twice_does_not_duplicate(): void
    {
        $service = app(GarmentCatalogService::class);

        $first = $service->installAll($this->stitchingCompany);
        $this->assertCount(25, $first['installed']);
        $this->assertSame([], $first['skipped']);

        $second = $service->installAll($this->stitchingCompany);
        $this->assertSame([], $second['installed']);
        $this->assertCount(25, $second['skipped']);

        $this->assertSame(25, StitchingGarmentType::count());

        $expectedFields = array_sum(array_map(
            fn (array $template) => count($template['fields']),
            GarmentCatalog::all(),
        ));
        $this->assertSame($expectedFields, StitchingMeasurementField::count());
    }

    public function test_existing_customized_template_is_not_overwritten(): void
    {
        app(GarmentCatalogService::class)->install($this->stitchingCompany, 'kurta');

        $type = StitchingGarmentType::where('catalog_key', 'kurta')->firstOrFail();
        $field = $type->measurementFields()->firstOrFail();
        app(StitchingMeasurementService::class)->updateField($field, [
            'label' => 'My Custom Chest',
            'is_active' => false,
        ]);
        $type->update(['name' => 'Kurta (customized)']);

        app(GarmentCatalogService::class)->installAll($this->stitchingCompany);

        $this->assertSame('Kurta (customized)', $type->fresh()->name);
        $this->assertSame('My Custom Chest', $field->fresh()->label);
        $this->assertFalse($field->fresh()->is_active);
        $this->assertSame(1, StitchingGarmentType::where('catalog_key', 'kurta')->count());
    }

    public function test_existing_custom_garment_with_a_conflicting_name_is_not_modified(): void
    {
        $measurements = app(StitchingMeasurementService::class);
        $custom = $measurements->createGarmentType($this->stitchingCompany, [
            'name' => 'Kurta',
            'description' => 'My own kurta',
        ]);
        $customField = $measurements->createField($custom, [
            'code' => 'my_chest',
            'label' => 'My Chest',
            'unit' => 'in',
        ]);

        $outcome = app(GarmentCatalogService::class)->install($this->stitchingCompany, 'kurta');

        $this->assertSame('conflict', $outcome['status']);
        $this->assertSame($custom->id, $outcome['garment_type_id']);
        $this->assertNull($custom->fresh()->catalog_key);
        $this->assertSame('Kurta', $custom->fresh()->name);
        $this->assertSame('My Chest', $customField->fresh()->label);
        $this->assertSame(1, StitchingGarmentType::count());
    }

    public function test_install_all_continues_past_a_name_conflict(): void
    {
        app(StitchingMeasurementService::class)->createGarmentType($this->stitchingCompany, ['name' => 'Sherwani']);

        $result = app(GarmentCatalogService::class)->installAll($this->stitchingCompany);

        $this->assertCount(24, $result['installed']);
        $this->assertCount(1, $result['conflicts']);
        $this->assertSame('sherwani', $result['conflicts'][0]['key']);
    }

    public function test_installation_is_company_isolated(): void
    {
        app(GarmentCatalogService::class)->install($this->stitchingCompany, 'saree_with_blouse');
        $other = $this->company($this->organization('OTH'.uniqid()), 'OTHER');

        $this->assertSame(0, StitchingGarmentType::forCompany($other->id)->count());
        $this->assertSame(1, StitchingGarmentType::forCompany($this->stitchingCompany->id)->count());
    }

    public function test_existing_orders_and_their_snapshots_are_unchanged(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $item = $order->items()->firstOrFail();
        $snapshotBefore = $item->measurements;
        $paidBefore = (string) $order->fresh()->paid_amount;
        $totalBefore = (string) $order->fresh()->total_amount;

        app(GarmentCatalogService::class)->installAll($this->stitchingCompany);

        $this->assertSame($snapshotBefore, $item->fresh()->measurements);
        $this->assertSame($paidBefore, (string) $order->fresh()->paid_amount);
        $this->assertSame($totalBefore, (string) $order->fresh()->total_amount);
        $this->assertSame(1, StitchingOrder::count());
    }

    public function test_http_install_requires_permission(): void
    {
        $cashier = $this->user('salesman');
        $this->member($cashier, $this->stitchingCompany, CompanyRole::Cashier);

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->post('/stitching/garment-types/catalog/shalwar_kameez')
            ->assertForbidden();

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->post('/stitching/garment-types/catalog')
            ->assertForbidden();
    }

    public function test_permission_override_can_install(): void
    {
        $user = $this->user('salesman');
        $this->member($user, $this->stitchingCompany, CompanyRole::Cashier);
        $user->companies()->updateExistingPivot($this->stitchingCompany->id, [
            'permission_overrides' => json_encode(['stitching.manage_garment_types' => true]),
        ]);

        $this->actingInCompany($user, $this->stitchingCompany)
            ->post('/stitching/garment-types/catalog/waistcoat')
            ->assertRedirect();

        $this->assertDatabaseHas('stitching_garment_types', ['catalog_key' => 'waistcoat']);
    }

    public function test_http_install_all_and_catalog_page_state(): void
    {
        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post('/stitching/garment-types/catalog/shalwar_kameez')
            ->assertRedirect();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/garment-types')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('stitching/GarmentTypes/Index')
                ->has('catalog', 25)
                ->where('catalog.0.key', 'shalwar_kameez')
                ->where('catalog.0.installed', true)
                ->where('catalog.0.field_count', 12)
                ->where('catalog.1.installed', false)
            );

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post('/stitching/garment-types/catalog')
            ->assertRedirect();

        $this->assertSame(25, StitchingGarmentType::count());
    }

    public function test_catalog_page_reports_a_name_conflict(): void
    {
        app(StitchingMeasurementService::class)->createGarmentType($this->stitchingCompany, ['name' => 'Kurta']);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/garment-types')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('catalog.1.key', 'kurta')
                ->where('catalog.1.conflict', true)
                ->where('catalog.1.installed', false)
            );
    }

    public function test_unknown_template_is_rejected(): void
    {
        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post('/stitching/garment-types/catalog/not_a_garment')
            ->assertSessionHasErrors('template');
    }

    public function test_disabled_capability_returns_not_found(): void
    {
        app(CompanyCapabilityService::class)->setEnabled($this->stitchingCompany, 'stitching.core', false);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post('/stitching/garment-types/catalog')
            ->assertNotFound();
    }
}
