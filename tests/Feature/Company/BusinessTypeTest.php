<?php

namespace Tests\Feature\Company;

use App\Domains\Authorization\CompanyRolePermissionMap;
use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Company\Services\BusinessTypeRegistry;
use App\Domains\Company\Services\CompanyBusinessTypeService;
use App\Domains\Company\Services\CompanyCapabilityService;
use App\Models\Company;
use App\Models\Sale;
use Inertia\Testing\AssertableInertia as Assert;

class BusinessTypeTest extends CompanyTestCase
{
    public function test_existing_companies_resolve_to_retail(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);

        $this->assertSame('retail', $company->fresh()->business_type);
        $this->assertSame('retail', app(CompanyCapabilityService::class)->businessType($company));
    }

    public function test_warehouse_profile_includes_warehouse_capabilities(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);
        $company->update(['business_type' => 'warehouse']);

        $service = app(CompanyCapabilityService::class);

        $this->assertTrue($service->isEnabled($company, 'warehouse.core'));
        $this->assertTrue($service->isEnabled($company, 'warehouse.production'));
        $this->assertTrue($service->isEnabled($company, 'warehouse.transfers'));
        $this->assertTrue($service->isEnabled($company, 'warehouse.wholesale'));
        $this->assertTrue($service->isEnabled($company, 'inventory.core'));
    }

    public function test_warehouse_capability_dependency_is_validated(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);
        $company->update(['business_type' => 'warehouse']);
        $service = app(CompanyCapabilityService::class);

        $service->setEnabled($company, 'warehouse.core', false);

        $this->assertFalse($service->isEnabled($company, 'warehouse.core'));
        $this->assertFalse($service->isEnabled($company, 'warehouse.production'));
        $this->assertFalse($service->isEnabled($company, 'warehouse.transfers'));
    }

    public function test_company_overrides_survive_business_type_changes(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);
        $service = app(CompanyCapabilityService::class);

        $service->setEnabled($company, 'warehouse.production', false);
        $company->update(['business_type' => 'warehouse']);

        $this->assertFalse($service->isEnabled($company, 'warehouse.production'));
    }

    public function test_business_type_change_is_blocked_after_operational_history(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);

        Sale::create([
            'company_id' => $company->id,
            'invoice_number' => 'BT-1',
            'date' => now()->toDateString(),
            'subtotal' => 10,
            'grand_total' => 10,
            'created_by' => 'Test',
        ]);

        $this->assertFalse(app(CompanyBusinessTypeService::class)->canChange($company, 'warehouse'));
    }

    public function test_invalid_business_type_is_rejected_on_company_creation(): void
    {
        $organization = $this->organization('BT');
        $base = $this->company($organization, 'BASE');
        $admin = $this->user();
        $this->member($admin, $base, CompanyRole::Admin, organizationRole: \App\Domains\Organization\Enums\OrganizationRole::Admin);

        $this->actingInCompany($admin, $base)
            ->post('/organization/companies', [
                'name' => 'Invalid Type',
                'code' => 'BAD',
                'status' => 'active',
                'business_type' => 'factory',
            ])
            ->assertSessionHasErrors('business_type');
    }

    public function test_workspace_exposes_business_type_to_company_creation(): void
    {
        $organization = $this->organization('BT');
        $base = $this->company($organization, 'BASE');
        $admin = $this->user();
        $this->member($admin, $base, CompanyRole::Admin, organizationRole: \App\Domains\Organization\Enums\OrganizationRole::Admin);

        $this->actingInCompany($admin, $base)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('managedCompanies.0.business_type', 'retail')
                ->where('managedCompanies.0.can_change_business_type', true)
                ->has('businessTypes', 2));
    }

    public function test_warehouse_company_can_be_created_through_workspace(): void
    {
        $organization = $this->organization('BT');
        $base = $this->company($organization, 'BASE');
        $admin = $this->user();
        $this->member($admin, $base, CompanyRole::Admin, organizationRole: \App\Domains\Organization\Enums\OrganizationRole::Admin);

        $this->actingInCompany($admin, $base)
            ->post('/organization/companies', [
                'name' => 'North Warehouse',
                'code' => 'WH1',
                'status' => 'active',
                'business_type' => 'warehouse',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $warehouse = Company::where('code', 'WH1')->firstOrFail();

        $this->assertSame('warehouse', $warehouse->business_type);
        $this->assertTrue(app(CompanyCapabilityService::class)->isEnabled($warehouse, 'warehouse.core'));
    }

    public function test_business_type_change_after_history_is_rejected_over_http(): void
    {
        $organization = $this->organization('BT');
        $company = $this->company($organization, 'BASE');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin, organizationRole: \App\Domains\Organization\Enums\OrganizationRole::Admin);
        $this->organizationAdmin($admin, $organization);

        Sale::create([
            'company_id' => $company->id,
            'invoice_number' => 'BT-HTTP-1',
            'date' => now()->toDateString(),
            'subtotal' => 10,
            'grand_total' => 10,
            'created_by' => 'Test',
        ]);

        $this->actingInCompany($admin, $company)
            ->put("/organization/companies/{$company->id}", [
                'name' => $company->name,
                'code' => $company->code,
                'status' => 'active',
                'business_type' => 'warehouse',
            ])
            ->assertSessionHasErrors('business_type');

        $this->assertSame('retail', $company->fresh()->business_type);
    }

    public function test_capability_overrides_do_not_cross_company_boundaries(): void
    {
        $organization = $this->organization('BT');
        $retail = $this->company($organization, 'RETAIL');
        $warehouse = $this->company($organization, 'WAREHOUSE');
        $warehouse->update(['business_type' => 'warehouse']);
        $service = app(CompanyCapabilityService::class);

        $service->setEnabled($warehouse, 'warehouse.production', false);

        $this->assertFalse($service->isEnabled($warehouse, 'warehouse.production'));
        $this->assertTrue($service->isEnabled($retail, 'inventory.core'));
        $this->assertFalse($service->isEnabled($retail, 'warehouse.core'));
    }

    public function test_warehouse_permissions_are_recognized_but_not_granted_to_salesman(): void
    {
        $map = app(CompanyRolePermissionMap::class);

        $this->assertTrue($map->allows(CompanyRole::Admin, 'warehouse.transfers.receive'));
        $this->assertFalse($map->allows(CompanyRole::Salesman, 'warehouse.transfers.receive'));
        $this->assertContains('warehouse.transfers.receive', $map->applyOverrides(
            $map->canonicalPermissions(CompanyRole::Salesman),
            ['warehouse.transfers.receive' => true],
        ));
    }

    public function test_capability_does_not_grant_permission(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);
        $company->update(['business_type' => 'warehouse']);
        $user = $this->user('salesman');
        $this->member($user, $company, CompanyRole::Salesman);

        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Salesman);

        $this->assertTrue(app(CompanyCapabilityService::class)->isEnabled($company, 'warehouse.transfers'));
        $this->assertFalse(app(CompanyRolePermissionMap::class)->allows(CompanyRole::Salesman, 'warehouse.transfers.receive'));
    }
}
