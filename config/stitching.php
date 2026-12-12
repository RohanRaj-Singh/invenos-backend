<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Production workflow
    |--------------------------------------------------------------------------
    | Allowed transitions, keyed by status value. Cancel is not a normal
    | transition: it is a separate authorized action. Authorized operators may
    | override the graph in either direction, but a terminal order is never
    | reopened.
    */
    'workflow' => [
        'received' => ['in_progress', 'cancelled'],
        // Fitting is optional: an order can go straight to ready.
        'in_progress' => ['ready_for_fitting', 'ready', 'cancelled'],
        'ready_for_fitting' => ['in_progress', 'ready', 'cancelled'],
        'ready' => ['delivered', 'cancelled'],
        'delivered' => [],
        'cancelled' => [],
    ],

    'measurement_units' => ['in', 'cm', 'mm'],

    'payment_methods' => ['cash', 'card', 'transfer', 'easypaisa', 'jazzcash'],

    'limits' => [
        'max_items' => 20,
        'max_quantity' => 999,
        'max_measurement_value' => 9999,
        'max_amount' => 99999999,
    ],
];
