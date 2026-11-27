<?php

namespace App\Domains\Contracts;

use App\Models\FinancialTransaction;

/**
 * Public cash-ledger write boundary.
 *
 * Shared domains may post or reverse cash through this contract, but may not
 * create FinancialTransaction rows directly.
 */
interface LedgerOperations
{
    /**
     * @return array{transaction: FinancialTransaction, created: bool}
     */
    public function record(array $attributes): array;

    public function reverse(FinancialTransaction $transaction, string $reason, ?string $user = null): FinancialTransaction;
}
