<?php

namespace App\Domains\Authorization;

use App\Domains\Company\Enums\CompanyRole;

final class CompanyRolePermissionMap
{
    /**
     * Legacy module/action surface still returned to the frontend. The
     * canonical permission names are derived through PermissionCatalog.
     */
    private const LEGACY_ACTIONS = [
        'dashboard' => ['view'],
        'products' => ['view', 'create', 'edit', 'delete'],
        'inventory' => ['view', 'adjustStock'],
        'purchases' => ['view', 'create', 'delete', 'print'],
        'sales' => ['view', 'create', 'delete', 'printInvoice'],
        'expenses' => ['view', 'create'],
        'reports' => ['view', 'print', 'export'],
        'returns' => ['view', 'manage'],
        'payments' => ['view', 'create', 'delete'],
        'contacts' => ['view', 'create', 'edit', 'delete'],
        'clinic' => ['view', 'manage'],
        'settings' => ['view', 'manage'],
        'lifecycle' => ['viewRecycleBin', 'restore', 'permanentDelete'],
    ];

    public function allows(CompanyRole $role, string $permission): bool
    {
        return in_array($permission, $this->permissions($role), true);
    }

    /**
     * Canonical permissions granted to a company role.
     *
     * @return string[]
     */
    public function permissions(CompanyRole $role): array
    {
        return match ($role) {
            CompanyRole::Admin => $this->adminPermissions(),
            CompanyRole::Manager => $this->managerPermissions(),
            CompanyRole::Cashier => $this->cashierPermissions(),
        };
    }

    /**
     * Legacy nested map consumed by Inertia and the existing frontend.
     */
    public function legacyMap(CompanyRole $role): array
    {
        $granted = $this->permissions($role);
        $map = [];

        foreach (self::LEGACY_ACTIONS as $module => $actions) {
            foreach ($actions as $action) {
                $permission = PermissionCatalog::companyPermission($module, $action);

                $map[$module][$action] = in_array($permission, $granted, true);
            }
        }

        // Platform and lifecycle concerns are never granted through company roles.
        $map['settings']['access'] = false;
        $map['lifecycle'] = [
            'viewRecycleBin' => false,
            'restore' => false,
            'permanentDelete' => false,
        ];

        return $map;
    }

    private function adminPermissions(): array
    {
        return $this->permissionsForModules([
            'dashboard', 'products', 'inventory', 'purchases', 'sales',
            'expenses', 'reports', 'returns', 'payments', 'contacts', 'clinic',
            'settings',
        ]);
    }

    private function managerPermissions(): array
    {
        return array_values(array_diff(
            $this->permissionsForModules([
                'dashboard', 'products', 'inventory', 'purchases', 'sales',
                'expenses', 'reports', 'returns', 'payments', 'contacts', 'clinic',
            ]),
            [
                'products.delete',
                'purchases.delete',
                'sales.delete',
                'payments.delete',
                'contacts.delete',
            ],
        ));
    }

    private function cashierPermissions(): array
    {
        return [
            'dashboard.view',
            'products.view',
            'inventory.view',
            'purchases.view',
            'sales.view', 'sales.create', 'sales.print_invoice',
            'expenses.view',
            'reports.view',
            'payments.view', 'payments.create',
            'contacts.view',
        ];
    }

    /**
     * @param  string[]  $modules
     * @return string[]
     */
    private function permissionsForModules(array $modules): array
    {
        $permissions = [];

        foreach ($modules as $module) {
            foreach (self::LEGACY_ACTIONS[$module] as $action) {
                $permissions[] = PermissionCatalog::companyPermission($module, $action);
            }
        }

        return array_values(array_unique($permissions));
    }
}
