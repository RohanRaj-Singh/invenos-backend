<?php

namespace Tests\Feature\Authorization;

use App\Domains\Company\Enums\CompanyRole;
use Tests\Feature\Company\CompanyTestCase;

class RouteAuthorizationTest extends CompanyTestCase
{
    public function test_cashier_cannot_manage_returns(): void
    {
        $user = $this->user('salesman');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($user, $company, CompanyRole::Cashier);

        $this->actingInCompany($user, $company)
            ->get('/returns/sale')
            ->assertForbidden();

        $this->actingInCompany($user, $company)
            ->post('/returns/sale', [])
            ->assertForbidden();

        $this->actingInCompany($user, $company)
            ->get('/sales/returns')
            ->assertForbidden();

        $this->actingInCompany($user, $company)
            ->get('/purchases/returns')
            ->assertForbidden();
    }

    public function test_cashier_cannot_create_contacts_or_access_clinic(): void
    {
        $user = $this->user('salesman');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($user, $company, CompanyRole::Cashier);

        $this->actingInCompany($user, $company)
            ->get('/contacts')
            ->assertOk();

        $this->actingInCompany($user, $company)
            ->post('/contacts', [])
            ->assertForbidden();

        $this->actingInCompany($user, $company)
            ->get('/clinic')
            ->assertForbidden();
    }

    public function test_cashier_can_view_payments_but_cannot_delete_them(): void
    {
        $user = $this->user('salesman');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($user, $company, CompanyRole::Cashier);

        $this->actingInCompany($user, $company)
            ->get('/payments')
            ->assertOk();

        $this->actingInCompany($user, $company)
            ->delete('/payments/1')
            ->assertForbidden();
    }

    public function test_manager_can_access_returns_contacts_and_clinic(): void
    {
        $user = $this->user('salesman');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($user, $company, CompanyRole::Manager);

        $this->actingInCompany($user, $company)
            ->get('/returns/sale')
            ->assertOk();

        $this->actingInCompany($user, $company)
            ->get('/contacts/create')
            ->assertOk();

        $this->actingInCompany($user, $company)
            ->get('/clinic')
            ->assertOk();
    }

    public function test_cashier_can_view_a_report_but_cannot_print_it(): void
    {
        $user = $this->user('salesman');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($user, $company, CompanyRole::Cashier);

        $this->actingInCompany($user, $company)
            ->get('/reports/stock')
            ->assertOk();

        $this->actingInCompany($user, $company)
            ->get('/reports/stock/print')
            ->assertForbidden();
    }

    public function test_company_admin_cannot_use_platform_lifecycle_actions(): void
    {
        $user = $this->user('salesman');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($user, $company, CompanyRole::Admin);

        // Sales and purchase deletion remain platform-only.
        $this->actingInCompany($user, $company)
            ->delete('/sales/1')
            ->assertForbidden();

        $this->actingInCompany($user, $company)
            ->delete('/purchases/1')
            ->assertForbidden();
    }

    public function test_product_deletion_requires_the_delete_permission(): void
    {
        $company = $this->company($this->organization('ORG-A'), 'LHR');

        // A manager can edit products but not delete them.
        $manager = $this->user('salesman');
        $this->member($manager, $company, CompanyRole::Manager);
        $this->actingInCompany($manager, $company)
            ->delete('/inventory/product/1')
            ->assertForbidden();

        // A cashier cannot delete products at all.
        $cashier = $this->user('salesman');
        $this->member($cashier, $company, CompanyRole::Cashier);
        $this->actingInCompany($cashier, $company)
            ->delete('/inventory/product/1')
            ->assertForbidden();

        // A company admin passes the permission gate; a missing product is 404.
        $admin = $this->user('salesman');
        $this->member($admin, $company, CompanyRole::Admin);
        $this->actingInCompany($admin, $company)
            ->delete('/inventory/product/999999')
            ->assertNotFound();
    }

    public function test_platform_admin_with_cashier_company_role_does_not_bypass_company_permissions(): void
    {
        $admin = $this->user('admin');
        $company = $this->company($this->organization('ORG-A'), 'LHR');
        $this->member($admin, $company, CompanyRole::Cashier);

        $this->actingInCompany($admin, $company)
            ->get('/inventory/add')
            ->assertForbidden();
    }
}
