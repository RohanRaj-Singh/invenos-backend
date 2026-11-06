<?php

namespace Tests\Feature\Workspace;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use Tests\Feature\Company\CompanyTestCase;
use Inertia\Testing\AssertableInertia as Assert;

class WorkspaceNavigationTest extends CompanyTestCase
{
    public function test_single_company_user_logs_into_company_erp(): void
    {
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $user = $this->user('salesman');
        $this->member($user, $company);

        $this->post('/login', [
            'login' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('dashboard'));
    }

    public function test_multi_company_user_logs_into_workspace(): void
    {
        $organization = $this->organization('ORG-A');
        $first = $this->company($organization, 'LHR');
        $second = $this->company($organization, 'NKN');
        $user = $this->user('salesman');
        $this->member($user, $first);
        $this->member($user, $second);

        $this->post('/login', [
            'login' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('workspace.index'));
    }

    public function test_organization_admin_without_company_logs_into_workspace(): void
    {
        $organization = $this->organization('ORG-A');
        $user = $this->user('salesman');
        $this->organizationAdmin($user, $organization);

        $this->post('/login', [
            'login' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('workspace.index'));
    }

    public function test_platform_admin_logs_into_platform_console(): void
    {
        $user = $this->user('admin');

        $this->post('/login', [
            'login' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('platform.organizations.index'));
    }

    public function test_workspace_page_renders_for_authenticated_user(): void
    {
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $user = $this->user('salesman');
        $this->member($user, $company);

        $this->actingAs($user)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Workspace/Index'));
    }

    public function test_company_switch_aligns_active_organization(): void
    {
        $organizationA = $this->organization('ORG-A');
        $organizationB = $this->organization('ORG-B');
        $companyA = $this->company($organizationA, 'LHR');
        $companyB = $this->company($organizationB, 'NKN');
        $user = $this->user('salesman');
        $this->member($user, $companyA);
        $this->member($user, $companyB);

        $this->actingAs($user)
            ->withSession([
                'active_company_id' => $companyA->id,
                'active_organization_id' => $organizationA->id,
            ])
            ->post('/company/switch', ['company_id' => $companyB->id])
            ->assertRedirect(route('dashboard'))
            ->assertSessionHas('active_company_id', $companyB->id)
            ->assertSessionHas('active_organization_id', $organizationB->id);
    }

    public function test_organization_switch_clears_company_from_another_organization(): void
    {
        $organizationA = $this->organization('ORG-A');
        $organizationB = $this->organization('ORG-B');
        $companyA = $this->company($organizationA, 'LHR');
        $user = $this->user('salesman');
        $this->organizationAdmin($user, $organizationA);
        $this->organizationAdmin($user, $organizationB);
        $this->member($user, $companyA, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingAs($user)
            ->withSession([
                'active_organization_id' => $organizationA->id,
                'active_company_id' => $companyA->id,
            ])
            ->post('/organization/switch', ['organization_id' => $organizationB->id])
            ->assertRedirect(route('workspace.index'))
            ->assertSessionHas('active_organization_id', $organizationB->id)
            ->assertSessionMissing('active_company_id');
    }

    public function test_platform_admin_can_open_platform_settings_and_utilities_without_company(): void
    {
        $user = $this->user('admin');

        $this->actingAs($user)
            ->get('/settings')
            ->assertOk();

        $this->actingAs($user)
            ->get('/platform/organizations')
            ->assertOk();

        $this->actingAs($user)
            ->get('/utilities/system-health')
            ->assertOk();

        $this->actingAs($user)
            ->get('/utilities/audit-log')
            ->assertOk();
    }
}
