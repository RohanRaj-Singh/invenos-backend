<?php

namespace Tests\Feature\Staff;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use App\Models\StaffProfile;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class StaffManagementTest extends CompanyTestCase
{
    public function test_an_internal_employee_is_linked_to_a_login_user(): void
    {
        $company = $this->company($this->organization('STF'), 'STF-A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $employee = $this->user('salesman');
        $this->member($employee, $company, CompanyRole::Salesman);

        $this->actingInCompany($admin, $company)
            ->post('/staff', [
                'user_id' => $employee->id,
                'create_login' => true,
                'login_mode' => 'link',
                'category' => 'employee',
                'relationship' => 'internal',
                'designation' => 'Cashier',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('staff_profiles', [
            'company_id' => $company->id,
            'user_id' => $employee->id,
            'category' => 'employee',
            'relationship' => 'internal',
            // Derived from the linked user when the operator leaves it blank.
            'display_name' => $employee->name,
        ]);
    }

    public function test_staff_can_be_created_with_a_new_login_account(): void
    {
        $company = $this->company($this->organization('STF'), 'STF-A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $email = 'new-cashier-'.uniqid().'@example.test';

        $this->actingInCompany($admin, $company)
            ->post('/staff', [
                'display_name' => 'Salman',
                'designation' => 'Cashier',
                'create_login' => true,
                'login_mode' => 'create',
                'new_account' => ['email' => $email, 'role' => 'salesman'],
            ])
            ->assertRedirect()
            ->assertSessionHas('initial_credentials');

        $profile = StaffProfile::firstOrFail();

        $this->assertNotNull($profile->user_id);
        $this->assertSame($email, $profile->user->email);
        $this->assertDatabaseHas('company_user', ['company_id' => $company->id, 'user_id' => $profile->user_id]);
    }

    public function test_staff_can_be_created_without_login_and_with_a_salary(): void
    {
        $company = $this->company($this->organization('STF'), 'STF-A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/staff', ['display_name' => 'Master Ali', 'monthly_salary' => 30000])
            ->assertRedirect();

        $profile = StaffProfile::firstOrFail();

        $this->assertNull($profile->user_id);
        $this->assertDatabaseHas('staff_salary_structures', [
            'staff_profile_id' => $profile->id,
            'monthly_salary' => 30000,
        ]);
    }

    public function test_the_hidden_login_fields_do_not_block_adding_a_person_without_login(): void
    {
        $company = $this->company($this->organization('STF'), 'STF-A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        // Exactly what the form sends when the checkbox is off: login_mode is
        // still 'link' and the account fields are empty.
        $this->actingInCompany($admin, $company)
            ->post('/staff', [
                'display_name' => 'Master Ali',
                'create_login' => false,
                'login_mode' => 'link',
                'user_id' => '',
                'new_account' => ['email' => '', 'username' => '', 'role' => 'salesman'],
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect();

        $this->assertNull(StaffProfile::firstOrFail()->user_id);
    }

    public function test_switching_to_create_mode_without_the_checkbox_is_not_required(): void
    {
        $company = $this->company($this->organization('STF'), 'STF-A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/staff', [
                'display_name' => 'Cutter',
                'create_login' => false,
                'login_mode' => 'create',
                'new_account' => ['email' => '', 'username' => '', 'role' => 'salesman'],
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect();
    }

    public function test_designation_suggestions_are_distinct_and_company_scoped(): void
    {
        $organization = $this->organization('STF');
        $companyA = $this->company($organization, 'STF-A');
        $companyB = $this->company($organization, 'STF-B');
        $admin = $this->user();
        $this->member($admin, $companyA, CompanyRole::Admin);

        foreach ([
            [$companyA, 'A1', 'Master'],
            [$companyA, 'A2', 'Master'],
            [$companyA, 'A3', 'Cutter'],
            [$companyA, 'A4', null],
            [$companyB, 'B1', 'Embroidery Worker'],
        ] as [$company, $name, $designation]) {
            StaffProfile::create([
                'company_id' => $company->id,
                'display_name' => $name,
                'designation' => $designation,
            ]);
        }

        $this->actingInCompany($admin, $companyA)
            ->get('/staff')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('designations', ['Cutter', 'Master']));
    }

    public function test_an_external_worker_needs_no_user_or_contact(): void
    {
        $company = $this->company($this->organization('STF'), 'STF-A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/staff', [
                'display_name' => 'Master Ali',
                'category' => 'master',
                'relationship' => 'external',
            ])
            ->assertRedirect();

        $profile = StaffProfile::where('display_name', 'Master Ali')->firstOrFail();

        $this->assertNull($profile->user_id);
        $this->assertNull($profile->contact_id);
        $this->assertSame('external', $profile->relationship);
    }

    public function test_the_same_user_cannot_be_registered_twice_in_one_company(): void
    {
        $company = $this->company($this->organization('STF'), 'STF-A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $employee = $this->user('salesman');
        $this->member($employee, $company, CompanyRole::Salesman);

        $this->actingInCompany($admin, $company)
            ->post('/staff', ['user_id' => $employee->id, 'create_login' => true, 'login_mode' => 'link', 'category' => 'employee'])
            ->assertRedirect();

        $this->actingInCompany($admin, $company)
            ->post('/staff', ['user_id' => $employee->id, 'create_login' => true, 'login_mode' => 'link', 'category' => 'employee'])
            ->assertSessionHasErrors('user_id');

        $this->assertSame(1, StaffProfile::where('user_id', $employee->id)->count());
    }

    public function test_a_contact_from_another_company_cannot_be_linked(): void
    {
        $organization = $this->organization('STF');
        $companyA = $this->company($organization, 'STF-A');
        $companyB = $this->company($organization, 'STF-B');
        $admin = $this->user();
        $this->member($admin, $companyA, CompanyRole::Admin);

        $foreignContact = Contact::create([
            'company_id' => $companyB->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Other Company Contact',
            'phone' => '0300-7777777',
        ]);

        $this->actingInCompany($admin, $companyA)
            ->post('/staff', ['contact_id' => $foreignContact->id, 'category' => 'worker'])
            ->assertNotFound();

        $this->assertSame(0, StaffProfile::count());
    }

    public function test_staff_are_company_isolated(): void
    {
        $organization = $this->organization('STF');
        $companyA = $this->company($organization, 'STF-A');
        $companyB = $this->company($organization, 'STF-B');
        $adminA = $this->user();
        $this->member($adminA, $companyA, CompanyRole::Admin);
        $adminB = $this->user();
        $this->member($adminB, $companyB, CompanyRole::Admin);

        $this->actingInCompany($adminA, $companyA)
            ->post('/staff', ['display_name' => 'Company A Worker', 'category' => 'worker'])
            ->assertRedirect();

        $profile = StaffProfile::firstOrFail();

        $this->actingInCompany($adminB, $companyB)
            ->get('/staff')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('staff', 0));

        $this->actingInCompany($adminB, $companyB)
            ->put("/staff/{$profile->id}", ['display_name' => 'Hijacked'])
            ->assertNotFound();
    }

    public function test_a_salesman_cannot_view_or_manage_staff(): void
    {
        $company = $this->company($this->organization('STF'), 'STF-A');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);

        $this->actingInCompany($salesman, $company)
            ->get('/staff')
            ->assertForbidden();

        $this->actingInCompany($salesman, $company)
            ->post('/staff', ['display_name' => 'Nope'])
            ->assertForbidden();
    }
}
