<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Company;
use Inertia\Testing\AssertableInertia as Assert;

class CompanyManagementTest extends CompanyTestCase
{
    public function test_global_admin_can_view_company_management(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($admin, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingInCompany($admin, $company)
            ->get('/organization/companies')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Organization/Companies')
                ->where('organization.id', $organization->id)
                ->has('managedCompanies', 1)
                ->where('managedCompanies.0.id', $company->id)
                ->where('currentCompanyId', $company->id));
    }

    public function test_non_admin_cannot_manage_companies(): void
    {
        $salesman = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($salesman, $company, CompanyRole::Manager);

        $this->actingInCompany($salesman, $company)
            ->get('/organization/companies')
            ->assertForbidden();
    }

    public function test_admin_can_create_a_company_and_becomes_its_admin(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $base = $this->company($organization, 'LHR');
        $this->member($admin, $base, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingInCompany($admin, $base)
            ->post('/organization/companies', [
                'name' => 'Nankana Retail',
                'code' => 'NKN',
                'legal_name' => 'Nankana Retail (Private) Limited',
                'status' => 'active',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $created = Company::query()->where('code', 'NKN')->firstOrFail();

        $this->assertSame($organization->id, $created->organization_id);
        $this->assertDatabaseHas('company_user', [
            'company_id' => $created->id,
            'user_id' => $admin->id,
            'role' => CompanyRole::Admin->value,
        ]);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $admin->id,
        ]);
    }

    public function test_company_code_is_unique_within_the_organization(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($admin, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/organization/companies', [
                'name' => 'Duplicate',
                'code' => 'LHR',
                'status' => 'active',
            ])
            ->assertSessionHasErrors('code');
    }

    public function test_admin_can_update_a_company(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $active = $this->company($organization, 'LHR');
        $target = $this->company($organization, 'NKN');
        $this->member($admin, $active, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingInCompany($admin, $active)
            ->put("/organization/companies/{$target->id}", [
                'name' => 'Nankana Retail Updated',
                'code' => 'NKN',
                'legal_name' => 'Nankana Retail LLC',
                'status' => 'inactive',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('companies', [
            'id' => $target->id,
            'name' => 'Nankana Retail Updated',
            'legal_name' => 'Nankana Retail LLC',
            'status' => 'inactive',
        ]);
    }

    public function test_active_company_cannot_be_deactivated_without_switching(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($admin, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingInCompany($admin, $company)
            ->put("/organization/companies/{$company->id}", [
                'name' => 'Lahore Retail',
                'code' => 'LHR',
                'status' => 'inactive',
            ])
            ->assertSessionHasErrors('status');

        $this->assertDatabaseHas('companies', [
            'id' => $company->id,
            'status' => 'active',
        ]);
    }

    public function test_admin_can_sync_company_members(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($admin, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $other = $this->user('salesman');
        $other->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Member->value,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $this->actingInCompany($admin, $company)
            ->post("/organization/companies/{$company->id}/members", [
                'members' => [
                    ['user_id' => $admin->id, 'role' => CompanyRole::Admin->value],
                    ['user_id' => $other->id, 'role' => CompanyRole::Manager->value],
                ],
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('company_user', [
            'company_id' => $company->id,
            'user_id' => $other->id,
            'role' => CompanyRole::Manager->value,
        ]);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $other->id,
        ]);
    }

    public function test_company_must_keep_at_least_one_admin(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($admin, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $other = $this->user('salesman');
        $other->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Member->value,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $this->actingInCompany($admin, $company)
            ->post("/organization/companies/{$company->id}/members", [
                'members' => [
                    ['user_id' => $other->id, 'role' => CompanyRole::Cashier->value],
                ],
            ])
            ->assertSessionHasErrors('members');

        $this->assertDatabaseHas('company_user', [
            'company_id' => $company->id,
            'user_id' => $admin->id,
            'role' => CompanyRole::Admin->value,
        ]);
    }

    public function test_company_from_another_organization_is_not_manageable(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($admin, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $foreign = $this->company($this->organization('ORG-B'), 'NKN');

        $this->actingInCompany($admin, $company)
            ->put("/organization/companies/{$foreign->id}", [
                'name' => 'Hijacked',
                'code' => 'NKN',
                'status' => 'active',
            ])
            ->assertNotFound();
    }

    public function test_creator_can_switch_to_the_new_company(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $base = $this->company($organization, 'LHR');
        $this->member($admin, $base, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingInCompany($admin, $base)
            ->post('/organization/companies', [
                'name' => 'Nankana Retail',
                'code' => 'NKN',
                'status' => 'active',
            ])
            ->assertRedirect();

        $created = Company::query()->where('code', 'NKN')->firstOrFail();

        $this->actingInCompany($admin, $base)
            ->post('/company/switch', ['company_id' => $created->id])
            ->assertRedirect(route('dashboard'))
            ->assertSessionHas('active_company_id', $created->id);
    }
}
