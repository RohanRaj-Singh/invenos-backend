<?php

namespace Tests\Feature\Organization;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Company;
use App\Models\Organization;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class OrganizationContextTest extends CompanyTestCase
{
    public function test_organization_admin_without_any_company_can_view_organization_administration(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);

        $this->actingAs($admin)
            ->get('/organization/companies')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Workspace/Index')
                ->where('organization.id', $organization->id)
                ->where('organizationAdmin', true)
                ->where('company', null));
    }

    public function test_organization_admin_without_company_membership_can_create_a_company(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);

        $this->actingAs($admin)
            ->post('/organization/companies', [
                'name' => 'Nankana Retail',
                'code' => 'NKN',
                'legal_name' => 'Nankana Retail (Private) Limited',
                'status' => 'active',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $company = Company::query()->where('code', 'NKN')->firstOrFail();

        $this->assertSame($organization->id, $company->organization_id);
        $this->assertDatabaseHas('company_user', [
            'company_id' => $company->id,
            'user_id' => $admin->id,
            'role' => CompanyRole::Admin->value,
        ]);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $admin->id,
            'role' => OrganizationRole::Admin->value,
        ]);
    }

    public function test_organization_member_cannot_administer_organization_structure(): void
    {
        $member = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $member->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Member->value,
        ]);

        $this->actingAs($member)
            ->get('/organization/companies')
            ->assertForbidden();
    }

    public function test_company_admin_does_not_gain_organization_administration(): void
    {
        $companyAdmin = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');

        $this->member(
            $companyAdmin,
            $company,
            CompanyRole::Admin,
            organizationRole: OrganizationRole::Member,
        );

        $this->actingInCompany($companyAdmin, $company)
            ->get('/organization/companies')
            ->assertForbidden();
    }

    public function test_inactive_organization_is_not_accessible(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A', 'inactive');
        $this->organizationAdmin($admin, $organization);

        $this->actingAs($admin)
            ->get('/organization/companies')
            ->assertRedirect(route('organization.select'));
    }

    public function test_soft_deleted_organization_is_not_accessible(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);
        $organization->delete();

        $this->actingAs($admin)
            ->get('/organization/companies')
            ->assertRedirect(route('organization.select'));
    }

    public function test_multiple_organizations_require_explicit_selection(): void
    {
        $admin = $this->user('admin');
        $first = $this->organization('ORG-A');
        $second = $this->organization('ORG-B');
        $this->organizationAdmin($admin, $first);
        $this->organizationAdmin($admin, $second);

        $this->actingAs($admin)
            ->get('/organization/companies')
            ->assertRedirect(route('organization.select'));

        $this->actingAs($admin)
            ->get('/organization/select')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Organization/SelectOrganization')
                ->has('organizations', 2));

        $this->actingAs($admin)
            ->post('/organization/switch', ['organization_id' => $second->id])
            ->assertRedirect(route('workspace.index'))
            ->assertSessionHas('active_organization_id', $second->id);

        $this->actingAs($admin)
            ->withSession(['active_organization_id' => $second->id])
            ->get('/organization/companies')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('organization.id', $second->id));
    }

    public function test_member_can_switch_to_an_accessible_organization(): void
    {
        $admin = $this->user('admin');
        $adminOrganization = $this->organization('ORG-A');
        $memberOrganization = $this->organization('ORG-B');
        $this->organizationAdmin($admin, $adminOrganization);
        $admin->organizations()->attach($memberOrganization->id, [
            'role' => OrganizationRole::Member->value,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $this->actingAs($admin)
            ->post('/organization/switch', ['organization_id' => $memberOrganization->id])
            ->assertRedirect(route('workspace.index'))
            ->assertSessionHas('active_organization_id', $memberOrganization->id);
    }

    public function test_organization_admin_with_revoked_company_membership_retains_organization_access(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($admin, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $admin->companies()->detach($company->id);

        $this->actingAs($admin)
            ->withSession(['active_company_id' => $company->id])
            ->get('/organization/companies')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('company', null)
                ->where('organization.id', $organization->id));
    }

    public function test_company_switch_does_not_grant_organization_admin_or_change_memberships(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $first = $this->company($organization, 'LHR');
        $second = $this->company($organization, 'NKN');

        $this->member($user, $first, CompanyRole::Manager, organizationRole: OrganizationRole::Member);
        $this->member($user, $second, CompanyRole::Manager, organizationRole: OrganizationRole::Member);

        $organizationMembershipCount = $user->organizations()->count();
        $companyMembershipCount = $user->companies()->count();

        $this->actingInCompany($user, $first)
            ->post('/company/switch', ['company_id' => $second->id])
            ->assertRedirect(route('dashboard'))
            ->assertSessionHas('active_company_id', $second->id);

        $this->assertSame($organizationMembershipCount, $user->organizations()->count());
        $this->assertSame($companyMembershipCount, $user->companies()->count());

        $this->actingInCompany($user, $second)
            ->get('/organization/companies')
            ->assertForbidden();
    }

    public function test_organization_context_is_isolated_between_requests(): void
    {
        $firstUser = $this->user('admin');
        $secondUser = $this->user('admin');
        $firstOrganization = $this->organization('ORG-A');
        $secondOrganization = $this->organization('ORG-B');

        $this->organizationAdmin($firstUser, $firstOrganization);
        $this->organizationAdmin($secondUser, $secondOrganization);

        $this->actingAs($firstUser)
            ->get('/organization/companies')
            ->assertInertia(fn (Assert $page) => $page
                ->where('organization.id', $firstOrganization->id));

        $this->actingAs($secondUser)
            ->get('/organization/companies')
            ->assertInertia(fn (Assert $page) => $page
                ->where('organization.id', $secondOrganization->id));
    }

    public function test_organization_admin_without_active_company_can_update_company_status(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->organizationAdmin($admin, $organization);

        $this->actingAs($admin)
            ->put("/organization/companies/{$company->id}", [
                'name' => 'Lahore Retail',
                'code' => 'LHR',
                'status' => 'inactive',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('companies', [
            'id' => $company->id,
            'status' => 'inactive',
        ]);
    }

    public function test_organization_admin_without_company_cannot_access_company_operations(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);

        $this->actingAs($admin)
            ->get('/')
            ->assertRedirect(route('company.no-company'));
    }

    public function test_legacy_settings_companies_route_redirects_to_the_workspace_hub(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);

        $this->actingAs($admin)
            ->get('/settings/companies')
            ->assertRedirect(route('workspace.index'));
    }

    public function test_organization_administration_is_not_available_to_anonymous_users(): void
    {
        $this->get('/organization/companies')->assertRedirect(route('login'));
    }

    public function test_organization_select_route_requires_authentication(): void
    {
        $this->get('/organization/select')->assertRedirect(route('login'));
    }

    public function test_organization_context_resolver_does_not_require_company_context(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);

        $this->assertNull(app(\App\Domains\Company\CompanyContext::class)->company());

        $this->actingAs($admin)
            ->get('/organization/companies')
            ->assertOk();

        $this->assertNull(app(\App\Domains\Company\CompanyContext::class)->company());
    }
}
