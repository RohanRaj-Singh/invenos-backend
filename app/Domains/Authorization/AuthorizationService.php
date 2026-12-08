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

    /** @var array<string, string[]> */
    private array $companyPermissionSets = [];

    /** Request-scoped memoization is cleared by the company middleware. */
    public function flushMemo(): void
    {
        $this->companyPermissionSets = [];
    }

    public function platformAllows(User $user, string $permission): bool
    {
        return \App\Models\PlatformAdmin::isPlatformAdmin($user->id)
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
        return in_array($permission, $this->companyPermissions($user, $company), true);
    }

    /**
     * Effective company capabilities = role profile + membership overrides.
     *
     * @return string[]
     */
    public function companyPermissions(User $user, Company $company): array
    {
        $key = "{$user->id}:{$company->id}";

        if (array_key_exists($key, $this->companyPermissionSets)) {
            return $this->companyPermissionSets[$key];
        }

        return $this->companyPermissionSets[$key] = $this->resolveCompanyPermissions($user, $company);
    }

    /**
     * @return string[]
     */
    private function resolveCompanyPermissions(User $user, Company $company): array
    {
        if ($company->status !== 'active' || $company->trashed()) {
            return [];
        }

        $organization = $company->organization;

        if ($organization === null || $organization->status !== 'active' || $organization->trashed()) {
            return [];
        }

        // Company membership never implies organization membership, but both
        // memberships are required for operational company access.
        if ($this->organizationResolver->roleFor($user, $organization) === null) {
            return [];
        }

        $membership = $this->companyResolver->membershipFor($user, $company);

        if ($membership === null) {
            return [];
        }

        if (($membership->status ?? 'active') !== 'active') {
            return [];
        }

        $role = \App\Domains\Company\Enums\CompanyRole::tryFrom((string) ($membership->role ?? ''));

        if ($role === null) {
            return [];
        }

        $overrides = [];

        if (! empty($membership->permission_overrides)) {
            $decoded = is_string($membership->permission_overrides)
                ? json_decode($membership->permission_overrides, true)
                : $membership->permission_overrides;

            $overrides = is_array($decoded) ? $decoded : [];
        }

        return $this->companyRoles->applyOverrides(
            $this->companyRoles->canonicalPermissions($role),
            $overrides,
        );
    }

    public function companyDiscountLimit(User $user, Company $company): ?float
    {
        $membership = $this->companyResolver->membershipFor($user, $company);

        if ($membership === null || $membership->max_discount_pct === null) {
            return null;
        }

        return (float) $membership->max_discount_pct;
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
