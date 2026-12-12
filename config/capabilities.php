<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Business profiles
    |--------------------------------------------------------------------------
    | A profile is a default set of capabilities. It is configuration, not a
    | runtime business-type branch. Companies may override individual keys.
    */
    'profiles' => [
        // Kept as an alias for older deployments/tests. New companies use the
        // retail business type, which resolves to the same core profile.
        'standard' => [
            'contacts.core',
            'products.core',
            'inventory.core',
            'purchasing.core',
            'sales.core',
            'payments.core',
            'expenses.core',
            'returns.core',
            'commission.core',
            'reports.core',
        ],
        'retail' => [
            'contacts.core',
            'products.core',
            'inventory.core',
            'purchasing.core',
            'sales.core',
            'payments.core',
            'expenses.core',
            'returns.core',
            'commission.core',
            'reports.core',
            'warehouse.transfers.receive',
            'stitching.core',
        ],
        'warehouse' => [
            'contacts.core',
            'products.core',
            'inventory.core',
            'purchasing.core',
            'sales.core',
            'payments.core',
            'expenses.core',
            'returns.core',
            'reports.core',
            'warehouse.core',
            'warehouse.production',
            'warehouse.transfers',
            'warehouse.transfers.receive',
            'warehouse.wholesale',
        ],
    ],

    'default_profile' => 'retail',

    /*
    |--------------------------------------------------------------------------
    | Capability definitions
    |--------------------------------------------------------------------------
    | Dependencies are capability keys that must also be enabled.
    */
    'capabilities' => [
        'contacts.core' => ['label' => 'Contacts', 'depends' => []],
        'products.core' => ['label' => 'Products', 'depends' => ['contacts.core']],
        'inventory.core' => ['label' => 'Inventory', 'depends' => ['products.core']],
        'purchasing.core' => ['label' => 'Purchasing', 'depends' => ['inventory.core']],
        'sales.core' => ['label' => 'Sales', 'depends' => ['inventory.core']],
        'payments.core' => ['label' => 'Payments', 'depends' => ['sales.core', 'purchasing.core']],
        'expenses.core' => ['label' => 'Expenses', 'depends' => []],
        'returns.core' => ['label' => 'Returns', 'depends' => ['sales.core', 'purchasing.core']],
        'commission.core' => ['label' => 'Commission', 'depends' => ['sales.core']],
        'reports.core' => ['label' => 'Reports', 'depends' => []],

        // Stitching & tailoring: a vertical module that reuses contacts,
        // payments, printing and settings rather than duplicating them.
        'stitching.core' => ['label' => 'Stitching & Tailoring', 'depends' => ['contacts.core']],

        // Warehouse extension capabilities. They enable extension workflows,
        // never permissions; the permission catalog remains authoritative.
        'warehouse.core' => ['label' => 'Warehouse', 'depends' => [
            'contacts.core', 'products.core', 'inventory.core',
            'purchasing.core', 'sales.core', 'reports.core',
        ]],
        'warehouse.production' => ['label' => 'Warehouse production', 'depends' => ['warehouse.core']],
        'warehouse.transfers' => ['label' => 'Stock transfers', 'depends' => ['warehouse.core']],
        'warehouse.transfers.receive' => ['label' => 'Incoming stock transfers', 'depends' => [
            'inventory.core', 'products.core', 'contacts.core',
        ]],
        'warehouse.wholesale' => ['label' => 'Wholesale selling', 'depends' => ['warehouse.core']],
    ],
];
