<?php

namespace Tests\Feature\Settings;

use App\Domains\Company\Enums\CompanyRole;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class UserAdministrationTest extends CompanyTestCase
{
    public function test_user_admin_screens_are_replaced_with_a_clear_placeholder(): void
    {
        $admin = $this->user('admin');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->get('/settings/users')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('settings/UsersUnavailable'));

        $this->actingInCompany($admin, $company)
            ->get('/settings/permissions')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('settings/UsersUnavailable'));
    }

    public function test_user_admin_mutations_are_disabled_instead_of_silently_failing(): void
    {
        $admin = $this->user('admin');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/settings/users', [])
            ->assertStatus(501);

        $this->actingInCompany($admin, $company)
            ->post('/settings/permissions/user/1', [])
            ->assertStatus(501);
    }
}
