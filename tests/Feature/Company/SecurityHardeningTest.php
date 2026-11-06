<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;

class SecurityHardeningTest extends CompanyTestCase
{
    public function test_inactive_user_cannot_authenticate(): void
    {
        $user = $this->user('salesman', false);

        $this->post('/login', [
            'login' => $user->username,
            'password' => 'password',
        ])->assertSessionHasErrors('login');

        $this->assertGuest();
    }

    public function test_metrics_endpoint_requires_authentication(): void
    {
        $this->getJson('/api/dashboard/metrics')->assertUnauthorized();
    }

    public function test_metrics_endpoint_requires_company_membership(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->getJson('/api/dashboard/metrics')
            ->assertForbidden();
    }

    public function test_metrics_endpoint_works_for_a_company_member(): void
    {
        $user = $this->user();
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($user, $company);

        $this->actingInCompany($user, $company)
            ->getJson('/api/dashboard/metrics')
            ->assertOk();
    }

    public function test_settings_require_a_global_admin(): void
    {
        $company = $this->company($this->organization('ORG-A'), 'LHR');

        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Admin);

        $this->actingInCompany($salesman, $company)
            ->put('/settings', ['business' => ['business_name' => 'Blocked']])
            ->assertForbidden();

        $admin = $this->user('admin');
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->put('/settings', ['business' => ['business_name' => 'Allowed']])
            ->assertRedirect()
            ->assertSessionHas('success');
    }

    public function test_audit_log_and_system_health_require_a_global_admin(): void
    {
        $company = $this->company($this->organization('ORG-A'), 'LHR');

        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Admin);

        $this->actingInCompany($salesman, $company)
            ->get('/utilities/audit-log')
            ->assertForbidden();

        $this->actingInCompany($salesman, $company)
            ->get('/utilities/system-health')
            ->assertForbidden();

        $admin = $this->user('admin');
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->get('/utilities/audit-log')
            ->assertOk();

        $this->actingInCompany($admin, $company)
            ->get('/utilities/system-health')
            ->assertOk();
    }

    public function test_cashier_cannot_adjust_stock(): void
    {
        $user = $this->user('salesman');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($user, $company, CompanyRole::Cashier);

        $this->actingInCompany($user, $company)
            ->post('/inventory/adjust', [
                'product_id' => 1,
                'type' => 'adjustment',
                'quantity' => 5,
            ])
            ->assertForbidden();
    }

    public function test_cashier_cannot_create_purchases_but_manager_can(): void
    {
        $company = $this->company($this->organization('ORG-A'), 'LHR');

        $cashier = $this->user('salesman');
        $this->member($cashier, $company, CompanyRole::Cashier);

        $this->actingInCompany($cashier, $company)
            ->get('/purchases/new')
            ->assertForbidden();

        $manager = $this->user('salesman');
        $this->member($manager, $company, CompanyRole::Manager);

        $this->actingInCompany($manager, $company)
            ->get('/purchases/new')
            ->assertOk();
    }

    public function test_cashier_can_use_the_pos(): void
    {
        $user = $this->user('salesman');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($user, $company, CompanyRole::Cashier);

        $this->actingInCompany($user, $company)
            ->get('/sales/pos')
            ->assertOk();
    }

    public function test_cashier_cannot_export_reports(): void
    {
        $user = $this->user('salesman');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($user, $company, CompanyRole::Cashier);

        $this->actingInCompany($user, $company)
            ->get('/reports/sales/export/csv')
            ->assertForbidden();
    }

    public function test_inactive_user_with_an_active_session_is_logged_out(): void
    {
        $user = $this->user();
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($user, $company);

        $user->update(['active' => false]);

        $this->actingInCompany($user, $company)
            ->get('/')
            ->assertRedirect('/login');

        $this->assertGuest();
    }
}
