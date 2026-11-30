<?php

namespace Tests\Feature\Workspace;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Company;
use App\Models\Organization;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class FirstRunOnboardingTest extends CompanyTestCase
{
    public function test_user_without_an_organization_can_create_one_from_workspace(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Workspace/Index')
                ->where('organization', null)
                ->where('canCreateOrganization', true)
                ->where('canSelectOrganization', false));

        $this->actingAs($user)
            ->post('/workspace/organization', ['name' => 'First Business'])
            ->assertRedirect(route('workspace.index'))
            ->assertSessionHas('success');

        $organization = Organization::where('name', 'First Business')->firstOrFail();
        $this->assertSame('FIRST-BUSINESS', $organization->code);
        $this->assertSame(
            OrganizationRole::Owner->value,
            $user->organizations()->whereKey($organization->id)->firstOrFail()->pivot->role,
        );
    }

    public function test_first_company_creation_opens_the_company_workspace(): void
    {
        $user = $this->user();
        $organization = $this->organization('FIRST');
        $user->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Owner->value,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $this->actingAs($user)
            ->withSession(['active_organization_id' => $organization->id])
            ->post('/organization/companies', [
                'name' => 'First Company',
                'code' => 'FIRST1',
                'status' => 'active',
                'business_type' => 'retail',
            ])
            ->assertRedirect(route('dashboard'))
            ->assertSessionHas('active_company_id');

        $company = Company::where('code', 'FIRST1')->firstOrFail();
        $this->assertSame($company->id, session('active_company_id'));
        $this->assertTrue($company->users()->whereKey($user->id)->exists());
    }

    public function test_creating_an_additional_company_does_not_change_the_active_company(): void
    {
        $organization = $this->organization('SECOND');
        $active = $this->company($organization, 'SECOND-A');
        $user = $this->user();
        $this->member($user, $active, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingAs($user)
            ->withSession([
                'active_organization_id' => $organization->id,
                'active_company_id' => $active->id,
            ])
            ->post('/organization/companies', [
                'name' => 'Second Company',
                'code' => 'SECOND-B',
                'status' => 'active',
                'business_type' => 'retail',
            ])
            ->assertRedirect()
            ->assertSessionHas('active_company_id', $active->id);
    }

    public function test_non_admin_only_sees_companies_they_can_access(): void
    {
        $organization = $this->organization('FILTER');
        $a = $this->company($organization, 'FILTER-A');
        $b = $this->company($organization, 'FILTER-B');
        $user = $this->user('salesman');
        $this->member($user, $a, CompanyRole::Cashier);

        $this->actingInCompany($user, $a)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('managedCompanies', 1)
                ->where('managedCompanies.0.id', $a->id)
                ->where('managedCompanies.0.name', $a->name));
    }

    public function test_organization_member_without_company_gets_workspace_guidance(): void
    {
        $organization = $this->organization('NOCOMP');
        $user = $this->user('salesman');
        $user->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Member->value,
            'status' => 'active',
            'joined_at' => now(),
        ]);
        $this->actingAs($user)
            ->withSession(['active_organization_id' => $organization->id])
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('organization.id', $organization->id)
                ->has('managedCompanies', 0)
                ->where('canCreateCompany', false)
                ->where('canCreateOrganization', false));
    }

    public function test_multi_organization_user_without_active_context_gets_selector_state(): void
    {
        $user = $this->user();
        $first = $this->organization('MULTI-A');
        $second = $this->organization('MULTI-B');
        foreach ([$first, $second] as $organization) {
            $user->organizations()->attach($organization->id, [
                'role' => OrganizationRole::Admin->value,
                'status' => 'active',
                'joined_at' => now(),
            ]);
        }

        $this->actingAs($user)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('organization', null)
                ->where('canCreateOrganization', false)
                ->where('canSelectOrganization', true)
                ->has('accessibleOrganizations', 2));
    }

    public function test_login_without_company_redirects_to_workspace(): void
    {
        $user = $this->user('salesman');
        $user->update(['password' => 'password']);

        $this->post('/login', [
            'login' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('workspace.index'));
    }
}
