<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use Tests\TestCase;

class CompanyRoleTest extends TestCase
{
    public function test_admin_has_full_company_module_permissions(): void
    {
        $permissions = CompanyRole::Admin->permissions();

        $this->assertTrue($permissions['products']['create']);
        $this->assertTrue($permissions['inventory']['adjustStock']);
        $this->assertTrue($permissions['reports']['export']);
        $this->assertFalse($permissions['settings']['access']);
        $this->assertFalse($permissions['lifecycle']['permanentDelete']);
    }

    public function test_manager_maps_to_the_admin_profile(): void
    {
        $permissions = CompanyRole::Manager->permissions();

        $this->assertTrue($permissions['products']['create']);
        $this->assertTrue($permissions['products']['delete']);
        $this->assertTrue($permissions['reports']['export']);
        $this->assertTrue($permissions['settings']['view']);
        $this->assertTrue($permissions['settings']['manage']);
    }

    public function test_company_admin_can_manage_company_settings(): void
    {
        $permissions = CompanyRole::Admin->permissions();

        $this->assertTrue($permissions['settings']['view']);
        $this->assertTrue($permissions['settings']['manage']);
    }

    public function test_cashier_has_limited_permissions(): void
    {
        $permissions = CompanyRole::Cashier->permissions();

        $this->assertFalse($permissions['products']['create']);
        $this->assertFalse($permissions['purchases']['create']);
        $this->assertTrue($permissions['sales']['create']);
        $this->assertFalse($permissions['reports']['export']);
        $this->assertFalse($permissions['settings']['access']);
    }

    public function test_can_helper_reads_the_permission_map(): void
    {
        $this->assertTrue(CompanyRole::Cashier->can('sales', 'create'));
        $this->assertFalse(CompanyRole::Cashier->can('sales', 'delete'));
        $this->assertFalse(CompanyRole::Cashier->can('settings', 'access'));
    }
}
