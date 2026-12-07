<?php

namespace Tests\Feature\Branding;

use App\Domains\Branding\Services\BrandingService;
use App\Models\Company;
use App\Models\Organization;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Branding lives with the company that owns it.
 *
 * These tests replaced an older suite that called the service with no company
 * context and posted to a branding endpoint that had no route. Branding is
 * company-scoped now, so a request without a company is refused rather than
 * silently written to a row every company shares.
 */
class BrandingTest extends TestCase
{
    use RefreshDatabase;

    private Company $company;

    protected function setUp(): void
    {
        parent::setUp();

        $organization = Organization::create(['name' => 'Test Org', 'code' => 'BT-ORG', 'status' => 'active']);
        $this->company = Company::create([
            'name' => 'Test Co', 'code' => 'BT-CO', 'status' => 'active',
            'organization_id' => $organization->id,
        ]);
    }

    public function test_branding_returns_defaults_when_no_settings(): void
    {
        $branding = app(BrandingService::class)->get($this->company);

        $this->assertArrayHasKey('business_name', $branding);
        $this->assertArrayHasKey('address', $branding);
        $this->assertArrayHasKey('phone', $branding);
        $this->assertArrayHasKey('email', $branding);
    }

    public function test_can_update_branding(): void
    {
        app(BrandingService::class)->update([
            'business_name' => 'My Clinic',
            'phone' => '+92 300 1234567',
        ], $this->company);

        $branding = app(BrandingService::class)->get($this->company);

        $this->assertEquals('My Clinic', $branding['business_name']);
        $this->assertEquals('+92 300 1234567', $branding['phone']);
    }

    public function test_branding_write_requires_a_company_context(): void
    {
        // The suite seeds a context in setUp(); branding must refuse to act
        // when it is gone, rather than writing to a row every company shares.
        app(\App\Domains\Company\CompanyContext::class)->clear();

        $this->expectException(\Symfony\Component\HttpKernel\Exception\HttpException::class);

        app(BrandingService::class)->update(['business_name' => 'No Company'], null);
    }
}
