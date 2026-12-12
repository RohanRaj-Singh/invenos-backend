<?php

namespace App\Domains\Authorization;

use Illuminate\Support\Str;

final class PermissionCatalog
{
    public const PLATFORM_SETTINGS_ACCESS = 'settings.access';

    public const PLATFORM_UTILITIES_ACCESS = 'utilities.access';

    public const PLATFORM_ORGANIZATIONS_PROVISION = 'platform.organizations.provision';

    public const ORGANIZATION_ADMIN = 'organization.admin';

    public const ORGANIZATION_CATALOG_MANAGE = 'organization.catalog.manage';

    public static function platformPermissions(): array
    {
        return [
            self::PLATFORM_SETTINGS_ACCESS,
            self::PLATFORM_UTILITIES_ACCESS,
            self::PLATFORM_ORGANIZATIONS_PROVISION,
            'lifecycle.delete-sales',
            'lifecycle.restore-sales',
            'lifecycle.delete-purchases',
            'lifecycle.restore-purchases',
            'lifecycle.delete-products',
            'lifecycle.archive-products',
            'lifecycle.archive-contacts',
            'lifecycle.view-recycle-bin',
            'lifecycle.restore-recycle-bin',
            'lifecycle.permanent-delete',
        ];
    }

    public static function organizationPermissions(): array
    {
        return [
            self::ORGANIZATION_ADMIN,
            'organization.view',
            'organization.update',
            'organization.members.view',
            'organization.members.manage',
            'organization.companies.view',
            'organization.companies.create',
            'organization.companies.update',
            'organization.companies.members.manage',
            self::ORGANIZATION_CATALOG_MANAGE,
            'organization.audit.view',
            'organization.ownership.transfer',
        ];
    }

    public static function companyPermissions(): array
    {
        return [
            'dashboard.view',
            'products.view', 'products.create', 'products.edit', 'products.delete', 'products.view_cost',
            'inventory.view', 'inventory.adjust_stock',
            'purchases.view', 'purchases.create', 'purchases.delete', 'purchases.print', 'purchases.view_cost',
            'sales.view', 'sales.view_own', 'sales.view_all', 'sales.create', 'sales.delete', 'sales.print_invoice',
            // Recording a sale that is 100% unpaid. Partial payments only need a
            // customer; unlimited credit additionally needs this permission.
            'sales.credit',
            'expenses.view', 'expenses.create',
            'reports.view', 'reports.print', 'reports.export', 'reports.view_financial',
            'returns.view', 'returns.manage',
            'payments.view', 'payments.create', 'payments.delete',
            'contacts.view', 'contacts.create', 'contacts.edit', 'contacts.delete', 'contacts.view_balance',
            'settings.view', 'settings.manage',
            'employees.manage', 'commissions.manage', 'commissions.payout', 'commissions.view',
            'warehouse.view',
            'warehouse.production.view', 'warehouse.production.create', 'warehouse.production.reverse',
            'warehouse.transfers.view', 'warehouse.transfers.create', 'warehouse.transfers.dispatch',
            'warehouse.transfers.receive', 'warehouse.transfers.cancel', 'warehouse.transfers.reverse',
            'warehouse.reports.view',
            'stitching.view', 'stitching.create', 'stitching.edit', 'stitching.cancel', 'stitching.print',
            'stitching.assign_tailor', 'stitching.update_status', 'stitching.override_status',
            'stitching.override_delivery', 'stitching.record_payment', 'stitching.reverse_payment',
            'stitching.manage_measurements', 'stitching.manage_garment_types', 'stitching.view_reports',
            'stitching.manage_settings',
        ];
    }

    /**
     * Convert the existing route middleware module/action pair to the
     * canonical permission name. Legacy camelCase actions remain accepted.
     */
    public static function companyPermission(string $module, string $action): string
    {
        return $module.'.'.Str::snake($action);
    }
}
