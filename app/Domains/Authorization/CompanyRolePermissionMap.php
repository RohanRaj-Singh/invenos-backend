<?php

namespace App\Domains\Authorization;

use App\Domains\Company\Enums\CompanyRole;

final class CompanyRolePermissionMap
{
    /**
     * Legacy module/action surface returned to the frontend. The canonical
     * permission names are derived through PermissionCatalog.
     */
    private const LEGACY_ACTIONS = [
        'dashboard' => ['view'],
        'products' => ['view', 'create', 'edit', 'delete', 'viewCost'],
        'inventory' => ['view', 'adjustStock'],
        'purchases' => ['view', 'create', 'delete', 'print', 'viewCost'],
        'sales' => ['view', 'viewOwn', 'viewAll', 'create', 'delete', 'printInvoice', 'credit'],
        'expenses' => ['view', 'create'],
        'reports' => ['view', 'print', 'export', 'viewFinancial'],
        'returns' => ['view', 'manage'],
        'payments' => ['view', 'create', 'delete'],
        'contacts' => ['view', 'create', 'edit', 'delete', 'viewBalance'],
        'settings' => ['view', 'manage'],
        'employees' => ['manage'],
        'commissions' => ['view', 'manage', 'payout'],
        'warehouse' => [
            'view',
            'production.view', 'production.create', 'production.reverse',
            'transfers.view', 'transfers.create', 'transfers.dispatch',
            'transfers.receive', 'transfers.cancel', 'transfers.reverse',
            'reports.view',
        ],
        'stitching' => [
            'view', 'create', 'edit', 'cancel', 'print',
            'assignTailor', 'updateStatus', 'overrideStatus', 'overrideDelivery',
            'recordPayment', 'reversePayment',
            'manageMeasurements', 'manageGarmentTypes', 'viewReports', 'manageSettings',
        ],
        'lifecycle' => ['viewRecycleBin', 'restore', 'permanentDelete'],
    ];

    public function allows(CompanyRole $role, string $permission): bool
    {
        return in_array($permission, $this->canonicalPermissions($role), true);
    }

    /**
     * Canonical capabilities granted by a role profile (ignoring overrides).
     *
     * @return string[]
     */
    public function canonicalPermissions(CompanyRole $role): array
    {
        return match ($role->profile()) {
            CompanyRole::Admin => PermissionCatalog::companyPermissions(),
            CompanyRole::Salesman => [
                'dashboard.view',
                'sales.view',
                'sales.view_own',
                'sales.create',
                'sales.print_invoice',
                'contacts.view',
                'products.view',
                'inventory.view',
                // Operational reports only: financial reports stay behind
                // reports.view_financial, which Salesman does not receive.
                'reports.view',
                'commissions.view',
            ],
            default => [],
        };
    }

    /**
     * Apply per-membership overrides to a canonical permission set.
     *
     * @param  string[]  $canonical
     * @param  array<string, mixed>  $overrides
     * @return string[]
     */
    public function applyOverrides(array $canonical, array $overrides): array
    {
        $effective = array_fill_keys($canonical, true);

        foreach ($overrides as $permission => $enabled) {
            if (! in_array($permission, PermissionCatalog::companyPermissions(), true)) {
                continue;
            }

            if ($enabled) {
                $effective[$permission] = true;
            } else {
                unset($effective[$permission]);
            }
        }

        return array_values(array_keys($effective));
    }

    /**
     * @param  string[]  $canonical
     * @return array<string, array<string, bool>>
     */
    public function nestedMap(array $canonical): array
    {
        $granted = array_fill_keys($canonical, true);
        $map = [];

        foreach (self::LEGACY_ACTIONS as $module => $actions) {
            foreach ($actions as $action) {
                $permission = PermissionCatalog::companyPermission($module, $action);
                $map[$module][$action] = isset($granted[$permission]);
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

    /**
     * Legacy nested map consumed by Inertia and the existing frontend.
     */
    public function legacyMap(CompanyRole $role): array
    {
        return $this->nestedMap($this->canonicalPermissions($role));
    }
}
