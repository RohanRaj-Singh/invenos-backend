<?php

namespace App\Domains\Authorization;

use App\Domains\Organization\Enums\OrganizationRole;

final class OrganizationRolePermissionMap
{
    public function allows(OrganizationRole $role, string $permission): bool
    {
        return in_array($permission, $this->permissions($role), true);
    }

    /**
     * @return string[]
     */
    public function permissions(OrganizationRole $role): array
    {
        return match ($role) {
            OrganizationRole::Owner => PermissionCatalog::organizationPermissions(),
            // Ownership transfer is reserved for the owner role.
            OrganizationRole::Admin => array_values(array_diff(
                PermissionCatalog::organizationPermissions(),
                ['organization.ownership.transfer'],
            )),
            OrganizationRole::Member => [],
        };
    }
}
