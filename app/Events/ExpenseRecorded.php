<?php

namespace App\Events;

use Illuminate\Foundation\Events\Dispatchable;

class ExpenseRecorded
{
    use Dispatchable;

    public function __construct(
        public readonly int $expenseId,
        public readonly int $companyId,
    ) {}
}
