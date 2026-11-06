<?php

namespace App\Domains\Company\Enums;

use App\Domains\Authorization\CompanyRolePermissionMap;

enum CompanyRole: string
{
    case Admin = 'admin';
    case Manager = 'manager';
    case Cashier = 'cashier';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Company Admin',
            self::Manager => 'Manager',
            self::Cashier => 'Cashier',
        };
    }

    public function isAdmin(): bool
    {
        return $this === self::Admin;
    }

    /**
     * Legacy nested map retained for Inertia compatibility.
     */
    public function permissions(): array
    {
        return app(CompanyRolePermissionMap::class)->legacyMap($this);
    }

    public function can(string $module, string $action): bool
    {
        return $this->permissions()[$module][$action] ?? false;
    }
}
