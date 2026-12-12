<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use Inertia\Testing\AssertableInertia as Assert;

class CompanyInertiaPropsTest extends CompanyTestCase
{
    public function test_company_and_permissions_are_shared(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $first = $this->company($organization, 'LHR');
        $second = $this->company($organization, 'NKN');

        $this->member($user, $first, CompanyRole::Manager);
        $this->member($user, $second, CompanyRole::Cashier);

        $this->actingInCompany($user, $first)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('company.id', $first->id)
                ->where('organization.id', $organization->id)
                ->has('companies', 2)
                ->where('permissions.products.create', true)
                ->where('permissions.settings.access', false)
                ->where('capabilities.0', 'dashboard.view'));
    }

    public function test_foreign_and_inactive_companies_are_not_shared(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $accessible = $this->company($organization, 'LHR');
        $inactive = $this->company($organization, 'NKN', 'inactive');
        $foreign = $this->company($this->organization('ORG-B'), 'WHL');

        $this->member($user, $accessible);
        $this->member($user, $inactive);

        $this->actingInCompany($user, $accessible)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('companies', 1)
                ->where('companies.0.id', $accessible->id));
    }

    public function test_cashier_permissions_are_limited(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, CompanyRole::Cashier);

        $this->actingInCompany($user, $company)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('permissions.products.create', false)
                ->where('permissions.sales.create', true)
                ->where('permissions.reports.export', false)
                ->where('permissions.settings.access', false));
    }

    public function test_guest_receives_empty_company_props(): void
    {
        $this->user('salesman');

        $this->get('/login')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('auth.user', null)
                ->where('company', null)
                ->where('companies', [])
                ->where('permissions', []));
    }

    public function test_no_company_page_receives_empty_company_props(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->get('/no-company')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('company', null)
                ->where('companies', []));
    }

    public function test_company_role_comes_from_membership_not_the_legacy_user_flag(): void
    {
        // First-run setup creates the owner with users.role = 'salesman' even
        // though they own the organization and administer the company.
        $owner = $this->user('salesman');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($owner, $company, CompanyRole::Admin);

        $this->actingInCompany($owner, $company)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('auth.user.role', 'salesman')
                ->where('companyRole', 'Admin'));

        $cashier = $this->user('admin');
        $this->member($cashier, $company, CompanyRole::Cashier);

        $this->actingInCompany($cashier, $company)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('auth.user.role', 'admin')
                ->where('companyRole', 'Salesman'));
    }
}
