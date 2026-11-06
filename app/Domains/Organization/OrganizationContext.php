<?php

namespace App\Domains\Organization;

use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Organization;
use Illuminate\Support\Collection;

class OrganizationContext
{
    private ?Organization $organization = null;

    private Collection $accessibleOrganizations;

    private ?OrganizationRole $role = null;

    public function __construct()
    {
        $this->accessibleOrganizations = collect();
    }

    public function set(?Organization $organization, Collection $accessibleOrganizations, ?OrganizationRole $role = null): void
    {
        $this->organization = $organization;
        $this->accessibleOrganizations = $accessibleOrganizations->values();
        $this->role = $role;
    }

    public function clear(): void
    {
        $this->set(null, collect(), null);
    }

    public function organization(): ?Organization
    {
        return $this->organization;
    }

    public function organizationId(): ?int
    {
        return $this->organization?->id;
    }

    public function hasOrganization(): bool
    {
        return $this->organization !== null;
    }

    public function requireOrganization(): Organization
    {
        abort_unless($this->organization !== null, 403, 'No active organization context.');

        return $this->organization;
    }

    public function accessibleOrganizations(): Collection
    {
        return $this->accessibleOrganizations;
    }

    public function role(): ?OrganizationRole
    {
        return $this->role;
    }

    public function isAdmin(): bool
    {
        return $this->role?->isAdmin() ?? false;
    }

    public function permissions(): array
    {
        return $this->role?->permissions() ?? [];
    }

    public function can(string $permission): bool
    {
        return $this->role?->can($permission) ?? false;
    }

    public function is(Organization|int $organization): bool
    {
        if ($this->organization === null) {
            return false;
        }

        $id = $organization instanceof Organization ? $organization->id : $organization;

        return $this->organization->id === $id;
    }
}
