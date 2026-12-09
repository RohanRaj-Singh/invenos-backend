<?php

use App\Providers\AppServiceProvider;
use App\Providers\AuthEventServiceProvider;
use App\Providers\LifecycleServiceProvider;

return [
    AppServiceProvider::class,
    AuthEventServiceProvider::class,
    LifecycleServiceProvider::class,
    TransactionServiceProvider::class,
];
