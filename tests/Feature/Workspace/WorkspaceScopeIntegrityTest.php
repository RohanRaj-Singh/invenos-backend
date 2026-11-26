<?php

namespace Tests\Feature\Workspace;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\CompanySetting;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Company\CompanyTestCase;

/**
 * The workspace may only expose business-scoped and installation-scoped data.
 * Company-scoped things (receipt settings, recycle bin contents) belong to the
 * company ERP and must never leak into a workspace screen.
 */
class WorkspaceScopeIntegrityTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_workspace_companies_come_only_from_the_active_business(): void
    {
        $organizationA = $this->organization('SCOPE-A');
        $organizationB = $this->organization('SCOPE-B');

        $companyA = $this->company($organizationA, 'SCOPEA');
        $companyB = $this->company($organizationB, 'SCOPEB');

        $user = $this->user();
        $this->member($user, $companyA, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);
        $this->member($user, $companyB, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        // Active business is A: B's company must not be listed as one of its own.
        $this->actingAs($user)
            ->withSession(['active_company_id' => $companyA->id, 'active_organization_id' => $organizationA->id])
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
                ->where('organization.id', $organizationA->id)
                ->has('managedCompanies', 1)
                ->where('managedCompanies.0.id', $companyA->id));
    }

    public function test_workspace_never_reads_company_scoped_stock_or_settings(): void
    {
        $organization = $this->organization('SCOPE');
        $company = $this->company($organization, 'SCOPEA');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        // A company-only setting must not surface on the workspace payload.
        app(\App\Domains\Settings\Services\CompanySettingService::class)
            ->update($company, ['sales' => ['invoice_prefix' => 'COMPANY-ONLY-']]);

        $this->actingInCompany($user, $company)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
                ->missing('companySettings')
                ->missing('products')
                ->missing('items'));
    }

    public function test_company_settings_are_written_to_the_company_row_not_the_global_row(): void
    {
        $organization = $this->organization('SCOPE');
        $company = $this->company($organization, 'SCOPEA');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);

        $globalBefore = Setting::first()?->values;

        $this->actingInCompany($user, $company)
            ->put('/company/settings', [
                'sales' => ['invoice_prefix' => 'SCOPE-'],
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('company_settings', ['company_id' => $company->id]);
        $this->assertSame('SCOPE-', CompanySetting::forCompany($company->id)->first()->values['sales']['invoice_prefix']);

        // The installation-wide row is a fallback source and must stay untouched.
        $this->assertSame($globalBefore, Setting::first()?->values);
    }

    public function test_a_company_without_settings_still_resolves_from_global_defaults(): void
    {
        $organization = $this->organization('SCOPE');
        $company = $this->company($organization, 'SCOPEA');

        $this->assertFalse(CompanySetting::forCompany($company->id)->exists());

        $settings = app(\App\Domains\Settings\Services\CompanySettingService::class)->get($company);

        $this->assertArrayHasKey('receipt', $settings);
        $this->assertArrayHasKey('pos', $settings);
        // Backup is installation-wide and must not be offered per company.
        $this->assertArrayNotHasKey('backup', $settings);
    }

    public function test_recycle_bin_is_company_scoped_even_though_it_is_routed_under_utilities(): void
    {
        $organization = $this->organization('SCOPE');
        $companyA = $this->company($organization, 'SCOPEA');
        $companyB = $this->company($organization, 'SCOPEB');
        $admin = $this->user('admin');
        $this->member($admin, $companyA, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);
        $this->member($admin, $companyB, CompanyRole::Admin);

        $sale = \App\Models\Sale::create([
            'company_id' => $companyB->id,
            'invoice_number' => 'SCOPE-BIN-B',
            'date' => now(),
            'subtotal' => 10,
            'grand_total' => 10,
            'amount_paid' => 10,
            'outstanding_balance' => 0,
            'payment_status' => 'paid',
            'created_by' => 'test',
        ]);
        $sale->delete();

        app(CompanyContext::class)->set($companyA, collect([$companyA]), CompanyRole::Admin);

        $this->actingInCompany($admin, $companyA)
            ->get('/utilities/recycle-bin?type=sales')
            ->assertOk()
            ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page->has('items', 0));
    }
}
