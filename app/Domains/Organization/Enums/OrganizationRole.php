<?php

namespace App\Domains\Organization\Enums;

use App\Domains\Authorization\OrganizationRolePermissionMap;

enum OrganizationRole: string
{
    case Owner = 'owner';
    case Admin = 'admin';
    case Member = 'member';

    public function label(): string
    {
        return match ($this) {
            self::Owner => 'Organization Owner',
            self::Admin => 'Organization Admin',
            self::Member => 'Member',
        };
    }

    public function isAdmin(): bool
    {
        return $this === self::Owner || $this === self::Admin;
    }

    /**
     * @return string[]
     */
    public function permissions(): array
    {
        return app(OrganizationRolePermissionMap::class)->permissions($this);
    }

    public function can(string $permission): bool
    {
        return app(OrganizationRolePermissionMap::class)->allows($this, $permission);
    }
}
