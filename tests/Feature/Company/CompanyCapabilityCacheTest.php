<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Services\CompanyCapabilityService;
use App\Models\CompanyCapability;

class CompanyCapabilityCacheTest extends CompanyTestCase
{
    public function test_capabilities_are_isolated_per_company_and_invalidated_on_change(): void
    {
        $organization = $this->organization('CAP');
        $companyA = $this->company($organization, 'CAPA');
        $companyB = $this->company($organization, 'CAPB');

        $service = app(CompanyCapabilityService::class);
        $definitions = $service->definitions();

        $capability = null;
        foreach ($definitions as $name => $definition) {
            if ($definition['depends'] === []) {
                $capability = $name;
                break;
            }
        }

        $this->assertNotNull($capability, 'the registry needs at least one root capability');

        CompanyCapability::updateOrCreate(
            ['company_id' => $companyA->id, 'capability' => $capability],
            ['enabled' => true],
        );
        CompanyCapability::updateOrCreate(
            ['company_id' => $companyB->id, 'capability' => $capability],
            ['enabled' => false],
        );

        $this->assertContains($capability, $service->enabled($companyA));
        $this->assertNotContains($capability, $service->enabled($companyB));

        // Changing A must not evict or alter B's cached set.
        $service->setEnabled($companyA, $capability, false);

        $this->assertNotContains($capability, $service->enabled($companyA));
        $this->assertNotContains($capability, $service->enabled($companyB));
    }
}
