<?php

namespace Tests\Feature\Company;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\Enums\CompanyRole;

class EmployeeCapabilityTest extends CompanyTestCase
{
    public function test_override_grants_then_revokes_a_capability(): void
    {
        $organization = $this->organization('CAP');
        $company = $this->company($organization, 'CAPCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $employee = $this->user('salesman');
        $this->member($employee, $company, CompanyRole::Salesman);

        $auth = app(AuthorizationService::class);

        $this->assertFalse($auth->companyAllows($employee, $company, 'sales.view_all'));

        $this->actingInCompany($admin, $company)
            ->put("/company/employees/{$employee->id}/capabilities", [
                'overrides' => ['sales.view_all' => true],
                'max_discount_pct' => 5,
            ])
            ->assertRedirect();

        $this->assertTrue($auth->companyAllows($employee, $company, 'sales.view_all'));
        $this->assertSame(5.0, $auth->companyDiscountLimit($employee, $company));

        $this->actingInCompany($admin, $company)
            ->put("/company/employees/{$employee->id}/capabilities", [
                'overrides' => ['sales.view_all' => false],
                'max_discount_pct' => null,
            ])
            ->assertRedirect();

        $this->assertFalse($auth->companyAllows($employee, $company, 'sales.view_all'));
        $this->assertNull($auth->companyDiscountLimit($employee, $company));
    }

    public function test_unknown_capability_is_rejected(): void
    {
        $organization = $this->organization('CAP2');
        $company = $this->company($organization, 'CAP2CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $employee = $this->user('salesman');
        $this->member($employee, $company, CompanyRole::Salesman);

        $this->actingInCompany($admin, $company)
            ->put("/company/employees/{$employee->id}/capabilities", [
                'overrides' => ['platform.admin' => true],
            ])
            ->assertSessionHasErrors('overrides');
    }
}
