<?php

namespace App\Events;

use Illuminate\Foundation\Events\Dispatchable;

class ProductionPosted
{
    use Dispatchable;

    public function __construct(
        public readonly int $productionEntryId,
        public readonly int $companyId,
    ) {}
}
