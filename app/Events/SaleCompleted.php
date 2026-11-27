<?php

namespace App\Events;

use Illuminate\Foundation\Events\Dispatchable;

class SaleCompleted
{
    use Dispatchable;

    public function __construct(
        public readonly int $saleId,
        public readonly int $companyId,
    ) {}
}
