<?php

namespace Tests\Feature\Stitching;

use App\Domains\Authorization\CompanyRolePermissionMap;
use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Company\Services\CompanyCapabilityService;

class StitchingAuthorizationTest extends StitchingTestCase
{
    private const STITCHING_PERMISSIONS = [
        'stitching.view', 'stitching.create', 'stitching.edit', 'stitching.cancel', 'stitching.print',
        'stitching.assign_tailor', 'stitching.update_status', 'stitching.override_status',
        'stitching.override_delivery', 'stitching.record_payment', 'stitching.reverse_payment',
        'stitching.manage_measurements', 'stitching.manage_garment_types', 'stitching.view_reports',
        'stitching.manage_settings',
    ];

    public function test_admin_holds_every_stitching_permission(): void
    {
        $map = app(CompanyRolePermissionMap::class);

        foreach (self::STITCHING_PERMISSIONS as $permission) {
            $this->assertTrue($map->allows(CompanyRole::Admin, $permission), $permission);
        }
    }

    public function test_cashier_holds_no_stitching_permission_by_default(): void
    {
        $map = app(CompanyRolePermissionMap::class);

        foreach (self::STITCHING_PERMISSIONS as $permission) {
            $this->assertFalse($map->allows(CompanyRole::Cashier, $permission), $permission);
        }
    }

    public function test_membership_override_can_grant_one_stitching_permission(): void
    {
        $map = app(CompanyRolePermissionMap::class);

        $granted = $map->applyOverrides(
            $map->canonicalPermissions(CompanyRole::Cashier),
            ['stitching.create' => true],
        );

        $this->assertContains('stitching.create', $granted);
        $this->assertNotContains('stitching.view', $granted);
    }

    public function test_nested_permission_map_exposes_stitching_actions(): void
    {
        $map = app(CompanyRolePermissionMap::class);

        $admin = $map->legacyMap(CompanyRole::Admin);
        $this->assertTrue($admin['stitching']['view']);
        $this->assertTrue($admin['stitching']['assignTailor']);
        $this->assertTrue($admin['stitching']['manageSettings']);

        $cashier = $map->legacyMap(CompanyRole::Cashier);
        $this->assertFalse($cashier['stitching']['view']);
    }

    public function test_stitching_capability_is_enabled_for_retail_and_not_for_warehouse(): void
    {
        $service = app(CompanyCapabilityService::class);
        $organization = $this->organization('CAP'.uniqid());
        $retail = $this->company($organization, 'R');
        $warehouse = $this->company($organization, 'W');
        $warehouse->update(['business_type' => 'warehouse']);

        $this->assertTrue($service->isEnabled($retail, 'stitching.core'));
        $this->assertFalse($service->isEnabled($warehouse, 'stitching.core'));

        $service->setEnabled($warehouse, 'stitching.core', true);
        $this->assertTrue($service->isEnabled($warehouse, 'stitching.core'));
    }

    public function test_capability_does_not_grant_permission(): void
    {
        $company = $this->company($this->organization('CAP'.uniqid()), 'C');
        $user = $this->user('salesman');
        $this->member($user, $company, CompanyRole::Cashier);
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Cashier);

        $this->assertTrue(app(CompanyCapabilityService::class)->isEnabled($company, 'stitching.core'));
        $this->assertFalse(app(CompanyRolePermissionMap::class)->allows(CompanyRole::Cashier, 'stitching.view'));
    }
}
