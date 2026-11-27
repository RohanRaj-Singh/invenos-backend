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
    ],

    'default_profile' => 'standard',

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
    ],
];
