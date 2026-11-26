<?php

namespace Tests\Feature\Workspace;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class WorkspaceHubTest extends CompanyTestCase
{
    public function test_hub_lists_the_business_companies_with_management_actions(): void
    {
        $organization = $this->organization('HUB');
        $companyA = $this->company($organization, 'HUBA');
        $companyB = $this->company($organization, 'HUBB');
        $admin = $this->user();
        $this->member($admin, $companyA, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);
        $this->member($admin, $companyB, CompanyRole::Admin);

        $this->actingInCompany($admin, $companyA)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Workspace/Index')
                ->where('organization.id', $organization->id)
                ->has('managedCompanies', 2)
                ->where('canCreateCompany', true)
                ->where('canManageCompanyAccess', true)
                ->where('currentCompanyId', $companyA->id)
                ->has('roles')
                ->has('users'));
    }

    public function test_hub_hides_create_and_access_actions_from_a_plain_member(): void
    {
        $organization = $this->organization('HUB');
        $company = $this->company($organization, 'HUBA');
        $cashier = $this->user();
        $this->member($cashier, $company, CompanyRole::Cashier, organizationRole: OrganizationRole::Member);

        $this->actingInCompany($cashier, $company)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('canCreateCompany', false)
                ->where('canManageCompanyAccess', false));
    }

    public function test_hub_renders_managed_companies_for_personal_company_admin(): void
    {
        // A company admin who is not an organization admin still sees their
        // companies, because the hub reads company membership, not org role.
        $organization = $this->organization('HUB');
        $company = $this->company($organization, 'HUBA');
        $user = $this->user('salesman');
        $this->member($user, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Member);

        $this->actingInCompany($user, $company)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('managedCompanies', 1)
                ->where('managedCompanies.0.id', $company->id)
                ->where('managedCompanies.0.is_member', true));
    }

    public function test_platform_admin_can_open_the_hub_without_a_company(): void
    {
        $admin = $this->user('admin');

        $this->actingAs($admin)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Workspace/Index')
                ->where('organization', null)
                ->has('managedCompanies', 0));
    }

    public function test_legacy_company_management_route_serves_the_hub(): void
    {
        $organization = $this->organization('HUB');
        $company = $this->company($organization, 'HUBA');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingInCompany($admin, $company)
            ->get('/organization/companies')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Workspace/Index')
                ->has('managedCompanies', 1));
    }

    public function test_hub_company_creation_still_works(): void
    {
        $organization = $this->organization('HUB');
        $base = $this->company($organization, 'HUBA');
        $admin = $this->user();
        $this->member($admin, $base, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingInCompany($admin, $base)
            ->post('/organization/companies', [
                'name' => 'Second Company',
                'code' => 'HUBB',
                'status' => 'active',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('companies', [
            'organization_id' => $organization->id,
            'code' => 'HUBB',
        ]);
    }
}
