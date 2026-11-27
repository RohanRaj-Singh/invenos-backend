<?php

namespace Tests\Feature\Workspace;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use Tests\Feature\Company\CompanyTestCase;

/**
 * The platform console was folded into the workspace shell. The tools stay
 * behind their original permission gates; only the surrounding layout changed.
 */
class WorkspaceSystemAccessTest extends CompanyTestCase
{
    public function test_company_user_cannot_reach_system_tools(): void
    {
        $organization = $this->organization('SYS');
        $company = $this->company($organization, 'SYSA');
        $user = $this->user('salesman');
        $this->member($user, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        foreach ([
            '/settings',
            '/settings/backup',
            '/utilities/audit-log',
            '/utilities/system-health',
            '/utilities/recycle-bin',
            '/platform/organizations',
        ] as $route) {
            $this->actingInCompany($user, $company)
                ->get($route)
                ->assertForbidden();
        }
    }

    public function test_platform_admin_reaches_system_tools_without_a_company(): void
    {
        $admin = $this->user('admin');

        foreach ([
            '/settings',
            '/settings/backup',
            '/utilities/audit-log',
            '/utilities/system-health',
            '/platform/organizations',
        ] as $route) {
            $this->actingAs($admin)->get($route)->assertOk();
        }
    }

    public function test_legacy_platform_business_and_receipt_settings_redirect_to_the_system_hub(): void
    {
        $admin = $this->user('admin');

        $this->actingAs($admin)->get('/settings/business')->assertRedirect(route('settings.index'));
        $this->actingAs($admin)->get('/settings/receipt')->assertRedirect(route('settings.index'));
    }

    public function test_hub_shows_system_section_only_to_platform_admins(): void
    {
        $organization = $this->organization('SYS');
        $company = $this->company($organization, 'SYSA');

        $member = $this->user('salesman');
        $this->member($member, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingInCompany($member, $company)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
                ->where('canUseSystem', false));

        $admin = $this->user('admin');

        $this->actingAs($admin)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
                ->where('canUseSystem', true));
    }
}
