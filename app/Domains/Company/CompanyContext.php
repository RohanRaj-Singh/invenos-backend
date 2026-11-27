<?php

namespace App\Domains\Company;

use App\Domains\Authorization\CompanyRolePermissionMap;
use App\Domains\Authorization\PermissionCatalog;
use App\Domains\Company\Enums\CompanyRole;
use App\Models\Company;
use App\Models\Organization;
use Illuminate\Support\Collection;

class CompanyContext
{
    private ?Company $company = null;

    private ?Organization $organization = null;

    private Collection $accessibleCompanies;

    private ?CompanyRole $role = null;

    /** @var string[] */
    private array $canonicalPermissions = [];

    private bool $permissionsResolved = false;

    public function __construct()
    {
        $this->accessibleCompanies = collect();
    }

    public function set(?Company $company, Collection $accessibleCompanies, ?CompanyRole $role = null): void
    {
        $this->company = $company;
        $this->organization = $company?->organization;
        $this->accessibleCompanies = $accessibleCompanies->values();
        $this->role = $role;
        $this->canonicalPermissions = [];
        $this->permissionsResolved = false;
    }

    /**
     * Fingerprint of the active membership so cached permissions are never
     * reused across companies.
     */
    public function setEffectivePermissions(array $canonicalPermissions): void
    {
        $this->canonicalPermissions = array_values(array_unique($canonicalPermissions));
        $this->permissionsResolved = true;
    }

    /**
     * @return string[]
     */
    public function canonicalPermissions(): array
    {
        return $this->canonicalPermissions;
    }

    public function clear(): void
    {
        $this->set(null, collect(), null);
    }

    public function company(): ?Company
    {
        return $this->company;
    }

    public function organization(): ?Organization
    {
        return $this->organization;
    }

    public function id(): ?int
    {
        return $this->company?->id;
    }

    public function hasCompany(): bool
    {
        return $this->company !== null;
    }

    public function requireCompany(): Company
    {
        abort_unless($this->company !== null, 403, 'No active company context.');

        return $this->company;
    }

    public function accessibleCompanies(): Collection
    {
        return $this->accessibleCompanies;
    }

    public function role(): ?CompanyRole
    {
        return $this->role;
    }

    public function permissions(): array
    {
        // An explicitly resolved (even empty) set must never fall back to role
        // defaults; doing so would re-advertise revoked capabilities.
        if ($this->permissionsResolved) {
            return app(CompanyRolePermissionMap::class)
                ->nestedMap($this->canonicalPermissions);
        }

        return $this->role?->profile()->permissions() ?? [];
    }

    public function can(string $module, string $action): bool
    {
        $permission = PermissionCatalog::companyPermission($module, $action);

        if ($this->permissionsResolved) {
            return in_array($permission, $this->canonicalPermissions, true);
        }

        return $this->role?->can($module, $action) ?? false;
    }

    public function is(Company|int $company): bool
    {
        if ($this->company === null) {
            return false;
        }

        $id = $company instanceof Company ? $company->id : $company;

        return $this->company->id === $id;
    }
}
