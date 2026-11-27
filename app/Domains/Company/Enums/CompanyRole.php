<?php

namespace App\Domains\Company\Enums;

use App\Domains\Authorization\CompanyRolePermissionMap;

enum CompanyRole: string
{
    case Admin = 'admin';
    case Salesman = 'salesman';

    /** Legacy aliases retained so existing rows keep working. */
    case Manager = 'manager';
    case Cashier = 'cashier';

    public function label(): string
    {
        return match ($this) {
            self::Admin, self::Manager => 'Admin',
            self::Salesman, self::Cashier => 'Salesman',
        };
    }

    /**
     * Collapse legacy roles onto the two supported profiles.
     */
    public function profile(): self
    {
        return match ($this) {
            self::Admin, self::Manager => self::Admin,
            self::Salesman, self::Cashier => self::Salesman,
        };
    }

    public function isAdmin(): bool
    {
        return $this->profile() === self::Admin;
    }

    public function isLegacy(): bool
    {
        return in_array($this, [self::Manager, self::Cashier], true);
    }

    /**
     * Legacy nested map retained for Inertia compatibility.
     */
    public function permissions(): array
    {
        return app(CompanyRolePermissionMap::class)->legacyMap($this->profile());
    }

    public function can(string $module, string $action): bool
    {
        return $this->permissions()[$module][$action] ?? false;
    }

    /**
     * Roles offered in the UI.
     *
     * @return array<int, self>
     */
    public static function assignable(): array
    {
        return [self::Admin, self::Salesman];
    }
}
