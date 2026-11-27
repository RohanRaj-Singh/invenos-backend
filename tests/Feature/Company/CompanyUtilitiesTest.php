<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use Inertia\Testing\AssertableInertia as Assert;

class CompanyUtilitiesTest extends CompanyTestCase
{
    private function companyAdmin($company)
    {
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);

        return $user;
    }

    public function test_company_admin_can_open_the_utilities_hub(): void
    {
        $organization = $this->organization('UTL1');
        $company = $this->company($organization, 'UTL1A');
        $admin = $this->companyAdmin($company);

        $this->actingInCompany($admin, $company)
            ->get('/company/utilities')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Company/Utilities'));
    }

    public function test_salesman_with_commission_view_can_open_the_utilities_hub(): void
    {
        $organization = $this->organization('UTL2');
        $company = $this->company($organization, 'UTL2A');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);

        $this->actingInCompany($salesman, $company)
            ->get('/company/utilities')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Company/Utilities'));
    }

    public function test_commission_screens_remain_reachable(): void
    {
        $organization = $this->organization('UTL3');
        $company = $this->company($organization, 'UTL3A');
        $admin = $this->companyAdmin($company);

        foreach ([
            '/company/commissions',
            '/company/commissions/calculator',
            '/company/commission-rules',
            '/company/settings/commissions',
        ] as $route) {
            $this->actingInCompany($admin, $company)->get($route)->assertOk();
        }
    }
}
