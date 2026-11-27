<?php

namespace App\Events;

use Illuminate\Foundation\Events\Dispatchable;

class PaymentRecorded
{
    use Dispatchable;

    public function __construct(
        public readonly int $transactionId,
        public readonly int $companyId,
    ) {}
}
