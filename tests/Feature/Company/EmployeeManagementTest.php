<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Invitation;
use App\Models\PlatformAdmin;
use Illuminate\Support\Facades\DB;

class EmployeeManagementTest extends CompanyTestCase
{
    private function companyAdmin($company)
    {
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);

        return $user;
    }

    public function test_admin_can_create_a_company_employee(): void
    {
        $organization = $this->organization('EMP');
        $company = $this->company($organization, 'EMPCO');
        $admin = $this->companyAdmin($company);

        $this->actingInCompany($admin, $company)
            ->post('/company/employees', [
                'name' => 'New Employee',
                'email' => 'new@example.com',
                'role' => 'salesman',
            ])
            ->assertRedirect()
            ->assertSessionHas('initial_credentials');

        $employee = \App\Models\User::where('email', 'new@example.com')->firstOrFail();

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $employee->id,
            'role' => 'member',
        ]);
        $this->assertDatabaseHas('company_user', [
            'company_id' => $company->id,
            'user_id' => $employee->id,
            'role' => 'salesman',
        ]);
        $this->assertDatabaseMissing('audit_logs', ['description' => $employee->password]);
    }

    public function test_employee_role_can_be_changed(): void
    {
        $organization = $this->organization('EMP2');
        $company = $this->company($organization, 'EMP2CO');
        $admin = $this->companyAdmin($company);
        $employee = $this->user('salesman');
        $this->member($employee, $company, CompanyRole::Salesman);

        $this->actingInCompany($admin, $company)
            ->put("/company/employees/{$employee->id}", ['role' => 'admin'])
            ->assertRedirect();

        $this->assertDatabaseHas('company_user', ['company_id' => $company->id, 'user_id' => $employee->id, 'role' => 'admin']);
    }

    public function test_suspended_employee_loses_company_access(): void
    {
        $organization = $this->organization('EMP3');
        $company = $this->company($organization, 'EMP3CO');
        $admin = $this->companyAdmin($company);
        $employee = $this->user('salesman');
        $this->member($employee, $company, CompanyRole::Salesman);

        $this->actingInCompany($admin, $company)
            ->put("/company/employees/{$employee->id}", ['status' => 'suspended'])
            ->assertRedirect();

        $this->assertDatabaseHas('company_user', ['company_id' => $company->id, 'user_id' => $employee->id, 'status' => 'suspended']);

        $this->assertFalse(app(\App\Domains\Authorization\AuthorizationService::class)
            ->companyAllows($employee, $company, 'sales.create'));
    }

    public function test_last_admin_cannot_be_suspended(): void
    {
        $organization = $this->organization('EMP4');
        $company = $this->company($organization, 'EMP4CO');
        $admin = $this->companyAdmin($company);

        $this->actingInCompany($admin, $company)
            ->put("/company/employees/{$admin->id}", ['status' => 'suspended'])
            ->assertSessionHasErrors('role');

        $this->assertDatabaseHas('company_user', ['company_id' => $company->id, 'user_id' => $admin->id, 'status' => 'active']);
    }

    public function test_employee_of_another_company_is_not_reachable(): void
    {
        $organization = $this->organization('EMP5');
        $companyA = $this->company($organization, 'EMP5A');
        $companyB = $this->company($organization, 'EMP5B');
        $adminA = $this->companyAdmin($companyA);
        $employeeB = $this->user('salesman');
        $this->member($employeeB, $companyB, CompanyRole::Salesman);

        $this->actingInCompany($adminA, $companyA)
            ->put("/company/employees/{$employeeB->id}", ['role' => 'admin'])
            ->assertNotFound();
    }

    public function test_admin_cannot_change_own_role_or_status(): void
    {
        $organization = $this->organization('EMP6');
        $company = $this->company($organization, 'EMP6CO');
        $admin = $this->companyAdmin($company);

        $this->actingInCompany($admin, $company)
            ->put("/company/employees/{$admin->id}", ['role' => 'salesman'])
            ->assertSessionHasErrors('role');

        $this->assertDatabaseHas('company_user', ['company_id' => $company->id, 'user_id' => $admin->id, 'role' => 'admin']);
    }

    public function test_admin_can_set_an_employee_password(): void
    {
        $organization = $this->organization('EMP7');
        $company = $this->company($organization, 'EMP7CO');
        $admin = $this->companyAdmin($company);
        $employee = $this->user('salesman');
        $this->member($employee, $company, CompanyRole::Salesman);

        $this->actingInCompany($admin, $company)
            ->post("/company/employees/{$employee->id}/password", ['password' => 'newpassword'])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('newpassword', $employee->fresh()->password));
    }

    public function test_employee_password_must_meet_the_minimum_length(): void
    {
        $organization = $this->organization('EMP7S');
        $company = $this->company($organization, 'EMP7SCO');
        $admin = $this->companyAdmin($company);
        $employee = $this->user('salesman');
        $this->member($employee, $company, CompanyRole::Salesman);

        $this->actingInCompany($admin, $company)
            ->post("/company/employees/{$employee->id}/password", ['password' => 'abc'])
            ->assertSessionHasErrors('password');

        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('password', $employee->fresh()->password));
    }

    public function test_admin_can_remove_company_membership(): void
    {
        $organization = $this->organization('EMP8');
        $company = $this->company($organization, 'EMP8CO');
        $admin = $this->companyAdmin($company);
        $employee = $this->user('salesman');
        $this->member($employee, $company, CompanyRole::Salesman);

        $this->actingInCompany($admin, $company)
            ->delete("/company/employees/{$employee->id}")
            ->assertRedirect();

        $this->assertDatabaseMissing('company_user', [
            'company_id' => $company->id,
            'user_id' => $employee->id,
        ]);
    }
}
