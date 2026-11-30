<?php

return [
    'default' => 'retail',

    /*
    |--------------------------------------------------------------------------
    | Business types
    |--------------------------------------------------------------------------
    | A type selects a default capability profile. It does not grant
    | permissions. Add future types here without changing controllers.
    */
    'types' => [
        'retail' => [
            'label' => 'Retail',
            'profile' => 'retail',
            'description' => 'Standard retail and counter-sales business.',
        ],
        'warehouse' => [
            'label' => 'Warehouse',
            'profile' => 'warehouse',
            'description' => 'Independent warehouse business with production, transfers and wholesale capabilities.',
        ],
    ],
];
