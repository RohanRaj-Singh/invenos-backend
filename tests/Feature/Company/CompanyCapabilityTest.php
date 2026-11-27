<?php

namespace Tests\Feature\Company;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Company\Services\CompanyCapabilityService;

class CompanyCapabilityTest extends CompanyTestCase
{
    public function test_company_receives_profile_defaults(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);
        $service = app(CompanyCapabilityService::class);

        $this->assertTrue($service->isEnabled($company, 'inventory.core'));
        $this->assertTrue($service->isEnabled($company, 'sales.core'));
        $this->assertContains('reports.core', $service->enabled($company));
    }

    public function test_company_override_disables_dependents(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);
        $service = app(CompanyCapabilityService::class);

        $service->setEnabled($company, 'inventory.core', false);

        $this->assertFalse($service->isEnabled($company, 'inventory.core'));
        $this->assertFalse($service->isEnabled($company, 'sales.core'));
        $this->assertFalse($service->isEnabled($company, 'purchasing.core'));
    }

    public function test_cannot_enable_capability_with_disabled_dependency(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);
        $service = app(CompanyCapabilityService::class);
        $service->setEnabled($company, 'inventory.core', false);

        $this->expectException(\InvalidArgumentException::class);
        $service->setEnabled($company, 'sales.core', true);
    }

    public function test_operational_route_is_blocked_when_capability_is_disabled(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);
        app(CompanyCapabilityService::class)->setEnabled($company, 'inventory.core', false);

        $this->actingInCompany($user, $company)
            ->get('/inventory')
            ->assertNotFound();
    }
}
