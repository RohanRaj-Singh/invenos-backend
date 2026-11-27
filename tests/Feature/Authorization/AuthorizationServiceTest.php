<?php

namespace Tests\Feature\Authorization;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Authorization\PermissionCatalog;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Domains\Organization\OrganizationContext;
use App\Models\Company;
use Tests\Feature\Company\CompanyTestCase;

class AuthorizationServiceTest extends CompanyTestCase
{
    private function service(): AuthorizationService
    {
        return app(AuthorizationService::class);
    }

    public function test_platform_admin_has_platform_permissions_only(): void
    {
        $admin = $this->user('admin');

        $this->assertTrue($this->service()->platformAllows($admin, PermissionCatalog::PLATFORM_SETTINGS_ACCESS));
        $this->assertTrue($this->service()->platformAllows($admin, PermissionCatalog::PLATFORM_UTILITIES_ACCESS));
        $this->assertFalse($this->service()->platformAllows($admin, 'organization.companies.create'));
        $this->assertFalse($this->service()->platformAllows($admin, 'products.create'));
    }

    public function test_organization_admin_permissions_are_scoped_to_organization(): void
    {
        $admin = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);

        $this->assertTrue($this->service()->organizationAllows($admin, $organization, 'organization.companies.create'));
        $this->assertTrue($this->service()->organizationAllows($admin, $organization, PermissionCatalog::ORGANIZATION_ADMIN));
        $this->assertFalse($this->service()->organizationAllows($admin, $organization, 'organization.ownership.transfer'));
        $this->assertFalse($this->service()->platformAllows($admin, PermissionCatalog::PLATFORM_SETTINGS_ACCESS));

        $member = $this->user('salesman');
        $member->organizations()->attach($organization->id, ['role' => OrganizationRole::Member->value]);

        $this->assertFalse($this->service()->organizationAllows($member, $organization, 'organization.companies.create'));
        $this->assertFalse($this->service()->organizationAllows($member, $organization, 'organization.view'));
    }

    public function test_company_roles_do_not_grant_organization_administration(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');

        $this->member($user, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Member);

        $this->assertTrue($this->service()->companyAllows($user, $company, 'products.create'));
        $this->assertFalse($this->service()->organizationAllows($user, $organization, 'organization.companies.create'));
        $this->assertFalse($this->service()->organizationAllows($user, $organization, PermissionCatalog::ORGANIZATION_ADMIN));
    }

    public function test_organization_admin_does_not_gain_company_access_without_membership(): void
    {
        $admin = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->organizationAdmin($admin, $organization);

        $this->assertTrue($this->service()->organizationAllows($admin, $organization, 'organization.admin'));
        $this->assertFalse($this->service()->companyAllows($admin, $company, 'products.view'));
    }

    public function test_company_permission_requires_organization_membership(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, CompanyRole::Admin, withOrganization: false);

        $this->assertFalse($this->service()->companyAllows($user, $company, 'products.view'));
    }

    public function test_platform_admin_does_not_bypass_company_permissions(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($admin, $company, CompanyRole::Cashier);

        $this->assertFalse($this->service()->companyAllows($admin, $company, 'products.create'));
        $this->assertTrue($this->service()->companyAllows($admin, $company, 'sales.create'));
    }

    public function test_cashier_and_manager_company_permissions(): void
    {
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');

        $cashier = $this->user('salesman');
        $this->member($cashier, $company, CompanyRole::Cashier);

        $this->assertTrue($this->service()->companyAllows($cashier, $company, 'sales.create'));
        $this->assertFalse($this->service()->companyAllows($cashier, $company, 'inventory.adjust_stock'));
        $this->assertFalse($this->service()->companyAllows($cashier, $company, 'returns.manage'));
        $this->assertFalse($this->service()->companyAllows($cashier, $company, 'reports.export'));

        $manager = $this->user('salesman');
        $this->member($manager, $company, CompanyRole::Manager);

        $this->assertTrue($this->service()->companyAllows($manager, $company, 'inventory.adjust_stock'));
        $this->assertTrue($this->service()->companyAllows($manager, $company, 'returns.manage'));
        // Manager now maps to the Admin profile, so destructive capabilities are
        // granted (the explicit migration decision in this milestone).
        $this->assertTrue($this->service()->companyAllows($manager, $company, 'products.delete'));
    }

    public function test_inactive_organization_and_company_are_denied(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A', 'inactive');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->assertFalse($this->service()->organizationAllows($user, $organization, 'organization.view'));
        $this->assertFalse($this->service()->companyAllows($user, $company, 'products.view'));
    }

    public function test_current_scope_helpers_resolve_the_scoped_context(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, CompanyRole::Manager, organizationRole: OrganizationRole::Admin);

        app(OrganizationContext::class)->set($organization, collect([$organization]), OrganizationRole::Admin);

        $this->assertTrue($this->service()->currentOrganizationAllows($user, 'organization.view'));
        $this->assertFalse($this->service()->currentOrganizationAllows($user, 'organization.ownership.transfer'));
    }

    public function test_organization_permission_catalog_is_enforced_for_admin_roles(): void
    {
        $owner = $this->user('salesman');
        $admin = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationOwner($owner, $organization);
        $this->organizationAdmin($admin, $organization);

        foreach ([
            'organization.view',
            'organization.update',
            'organization.members.view',
            'organization.members.invite',
            'organization.members.manage',
            'organization.companies.view',
            'organization.companies.create',
            'organization.companies.update',
            'organization.companies.members.manage',
            'organization.catalog.manage',
            'organization.audit.view',
        ] as $permission) {
            $this->assertTrue($this->service()->organizationAllows($admin, $organization, $permission), $permission);
            $this->assertTrue($this->service()->organizationAllows($owner, $organization, $permission), $permission);
        }

        $this->assertFalse($this->service()->organizationAllows($admin, $organization, 'organization.ownership.transfer'));
        $this->assertTrue($this->service()->organizationAllows($owner, $organization, 'organization.ownership.transfer'));
    }

    public function test_organization_does_not_grant_company_permission_through_organization_role(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, CompanyRole::Cashier, organizationRole: OrganizationRole::Admin);

        $this->assertTrue($this->service()->organizationAllows($user, $organization, 'organization.admin'));
        $this->assertFalse($this->service()->companyAllows($user, $company, 'products.delete'));
    }
}
