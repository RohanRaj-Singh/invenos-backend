<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use Inertia\Testing\AssertableInertia as Assert;

class CompanyContextTest extends CompanyTestCase
{
    public function test_a_single_accessible_company_is_selected_automatically(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company);

        $this->actingAs($user)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('company.id', $company->id)
                ->where('organization.id', $organization->id));
    }

    public function test_the_session_company_takes_priority(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $first = $this->company($organization, 'LHR');
        $second = $this->company($organization, 'NKN');

        $this->member($user, $first);
        $this->member($user, $second);

        $this->actingInCompany($user, $second)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('company.id', $second->id));
    }

    public function test_multiple_organizations_without_a_session_do_not_select_a_company(): void
    {
        $user = $this->user();
        $firstOrganization = $this->organization('ORG-A');
        $secondOrganization = $this->organization('ORG-B');
        $first = $this->company($firstOrganization, 'LHR');
        $second = $this->company($secondOrganization, 'NKN');

        $this->member($user, $first);
        $this->member($user, $second);

        $this->actingAs($user)
            ->get('/')
            ->assertRedirect(route('company.no-company'));

        $this->actingAs($user)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('company', null)
                ->has('companies', 2));
    }

    public function test_a_single_company_derives_its_organization_when_multiple_organizations_are_accessible(): void
    {
        $user = $this->user();
        $firstOrganization = $this->organization('ORG-A');
        $secondOrganization = $this->organization('ORG-B');
        $company = $this->company($secondOrganization, 'NKN');

        $user->organizations()->attach($firstOrganization->id, [
            'role' => 'member',
            'status' => 'active',
            'joined_at' => now(),
        ]);
        $this->member($user, $company);

        $this->actingAs($user)
            ->get('/')
            ->assertOk()
            ->assertSessionHas('active_organization_id', $secondOrganization->id)
            ->assertInertia(fn (Assert $page) => $page
                ->where('company.id', $company->id)
                ->where('organization.id', $secondOrganization->id));
    }

    public function test_a_session_company_from_another_organization_is_not_retained(): void
    {
        $user = $this->user();
        $firstOrganization = $this->organization('ORG-A');
        $secondOrganization = $this->organization('ORG-B');
        $firstCompany = $this->company($firstOrganization, 'LHR');
        $secondCompany = $this->company($secondOrganization, 'NKN');

        $this->member($user, $firstCompany);
        $this->member($user, $secondCompany);

        $this->actingAs($user)
            ->withSession([
                'active_organization_id' => $firstOrganization->id,
                'active_company_id' => $secondCompany->id,
            ])
            ->get('/')
            ->assertOk()
            ->assertSessionHas('active_company_id', $firstCompany->id)
            ->assertInertia(fn (Assert $page) => $page
                ->where('company.id', $firstCompany->id)
                ->where('organization.id', $firstOrganization->id));
    }

    public function test_company_requires_organization_membership(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, withOrganization: false);

        $this->actingAs($user)
            ->get('/')
            ->assertRedirect(route('company.no-company'));
    }

    public function test_inactive_company_is_not_accessible(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR', 'inactive');
        $this->member($user, $company);

        $this->actingAs($user)
            ->get('/')
            ->assertRedirect(route('company.no-company'));
    }

    public function test_inactive_organization_is_not_accessible(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A', 'inactive');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company);

        $this->actingAs($user)
            ->get('/')
            ->assertRedirect(route('company.no-company'));
    }

    public function test_soft_deleted_company_is_not_accessible(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company);
        $company->delete();

        $this->actingAs($user)
            ->get('/')
            ->assertRedirect(route('company.no-company'));
    }

    public function test_soft_deleted_organization_is_not_accessible(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company);
        $organization->delete();

        $this->actingAs($user)
            ->get('/')
            ->assertRedirect(route('company.no-company'));
    }

    public function test_invalid_session_company_falls_back_to_an_accessible_company(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company);

        $this->actingAs($user)
            ->withSession(['active_company_id' => 999999])
            ->get('/')
            ->assertOk()
            ->assertSessionHas('active_company_id', $company->id)
            ->assertInertia(fn (Assert $page) => $page->where('company.id', $company->id));
    }

    public function test_inactive_user_is_logged_out(): void
    {
        $user = $this->user('admin', false);
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company);

        $this->actingAs($user)
            ->get('/')
            ->assertRedirect('/login');

        $this->assertGuest();
    }

    public function test_user_without_company_is_redirected_to_no_company(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->get('/')
            ->assertRedirect(route('company.no-company'));
    }

    public function test_no_company_page_renders(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->get('/no-company')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Company/NoCompany'));
    }

    public function test_company_context_does_not_leak_between_requests(): void
    {
        $firstUser = $this->user();
        $firstOrganization = $this->organization('ORG-A');
        $firstCompany = $this->company($firstOrganization, 'LHR');
        $this->member($firstUser, $firstCompany);

        $secondUser = $this->user();
        $secondOrganization = $this->organization('ORG-B');
        $secondCompany = $this->company($secondOrganization, 'NKN');
        $this->member($secondUser, $secondCompany);

        $this->actingInCompany($firstUser, $firstCompany)
            ->get('/')
            ->assertInertia(fn (Assert $page) => $page->where('company.id', $firstCompany->id));

        $this->flushSession();

        $this->actingInCompany($secondUser, $secondCompany)
            ->get('/')
            ->assertInertia(fn (Assert $page) => $page->where('company.id', $secondCompany->id));
    }

    public function test_manager_permissions_are_shared(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, CompanyRole::Manager);

        $this->actingInCompany($user, $company)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('permissions.products.create', true)
                ->where('permissions.settings.access', false));
    }
}
