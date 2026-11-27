<?php

namespace App\Events;

use Illuminate\Foundation\Events\Dispatchable;

class PurchaseReceived
{
    use Dispatchable;

    public function __construct(
        public readonly int $purchaseId,
        public readonly int $companyId,
    ) {}
}
