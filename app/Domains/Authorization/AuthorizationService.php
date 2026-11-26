<?php

namespace App\Domains\Authorization;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Services\CompanyResolver;
use App\Domains\Organization\OrganizationContext;
use App\Domains\Organization\Services\OrganizationResolver;
use App\Models\Company;
use App\Models\Organization;
use App\Models\User;

class AuthorizationService
{
    public function __construct(
        private readonly OrganizationContext $organizationContext,
        private readonly CompanyContext $companyContext,
        private readonly OrganizationResolver $organizationResolver,
        private readonly CompanyResolver $companyResolver,
        private readonly OrganizationRolePermissionMap $organizationRoles,
        private readonly CompanyRolePermissionMap $companyRoles,
    ) {}

    public function platformAllows(User $user, string $permission): bool
    {
        return $user->isAdmin()
            && in_array($permission, PermissionCatalog::platformPermissions(), true);
    }

    public function organizationAllows(User $user, Organization $organization, string $permission): bool
    {
        if ($organization->status !== 'active' || $organization->trashed()) {
            return false;
        }

        $role = $this->organizationResolver->roleFor($user, $organization);

        return $role !== null && $this->organizationRoles->allows($role, $permission);
    }

    public function companyAllows(User $user, Company $company, string $permission): bool
    {
        if ($company->status !== 'active' || $company->trashed()) {
            return false;
        }

        $organization = $company->organization;

        if ($organization === null || $organization->status !== 'active' || $organization->trashed()) {
            return false;
        }

        // Company membership never implies organization membership, but both
        // memberships are required for operational company access.
        if ($this->organizationResolver->roleFor($user, $organization) === null) {
            return false;
        }

        $role = $this->companyResolver->roleFor($user, $company);

        return $role !== null && $this->companyRoles->allows($role, $permission);
    }

    public function currentOrganizationAllows(User $user, string $permission): bool
    {
        $organization = $this->organizationContext->organization();

        return $organization !== null && $this->organizationAllows($user, $organization, $permission);
    }

    public function currentCompanyAllows(User $user, string $permission): bool
    {
        $company = $this->companyContext->company();

        return $company !== null && $this->companyAllows($user, $company, $permission);
    }

    /**
     * Shared catalog mutations are governed by the organization that owns the
     * catalog, not by the active company's operational product permissions.
     * Platform administrator status does not bypass organization catalog roles.
     */
    public function catalogAllows(User $user): bool
    {
        return $this->currentOrganizationAllows($user, PermissionCatalog::ORGANIZATION_CATALOG_MANAGE);
    }
}
