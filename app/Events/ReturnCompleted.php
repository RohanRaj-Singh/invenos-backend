<?php

namespace App\Events;

use Illuminate\Foundation\Events\Dispatchable;

class ReturnCompleted
{
    use Dispatchable;

    public function __construct(
        public readonly int $returnId,
        public readonly int $companyId,
    ) {}
}
