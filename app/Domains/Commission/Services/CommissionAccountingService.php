<?php

namespace App\Domains\Commission\Services;

use App\Models\CommissionCalculation;
use Illuminate\Support\Facades\DB;

/**
 * Commission accrual values derived from the authoritative commission records.
 * No Expense row and no second ledger are created.
 */
class CommissionAccountingService
{
    public function expenseBetween(int $companyId, string $from, string $to): float
    {
        $base = (float) CommissionCalculation::forCompany($companyId)
            ->whereIn('status', ['approved', 'paid'])
            ->whereNotNull('approved_at')
            ->whereDate('approved_at', '>=', $from)
            ->whereDate('approved_at', '<=', $to)
            ->sum('total_commission');

        $adjustments = (float) DB::table('commission_adjustments as a')
            ->join('commission_calculations as c', 'c.id', '=', 'a.calculation_id')
            ->where('c.company_id', $companyId)
            ->whereIn('c.status', ['approved', 'paid'])
            ->whereNotNull('a.recognized_at')
            ->whereDate('a.recognized_at', '>=', $from)
            ->whereDate('a.recognized_at', '<=', $to)
            ->sum('a.amount');

        return round($base + $adjustments, 2);
    }

    public function payableAsOf(int $companyId, string $asOf): float
    {
        $base = (float) CommissionCalculation::forCompany($companyId)
            ->whereIn('status', ['approved', 'paid'])
            ->whereNotNull('approved_at')
            ->whereDate('approved_at', '<=', $asOf)
            ->sum('total_commission');

        $adjustments = (float) DB::table('commission_adjustments as a')
            ->join('commission_calculations as c', 'c.id', '=', 'a.calculation_id')
            ->where('c.company_id', $companyId)
            ->whereIn('c.status', ['approved', 'paid'])
            ->whereNotNull('a.recognized_at')
            ->whereDate('a.recognized_at', '<=', $asOf)
            ->sum('a.amount');

        $paid = (float) CommissionCalculation::forCompany($companyId)
            ->where('status', 'paid')
            ->whereNotNull('paid_at')
            ->whereDate('paid_at', '<=', $asOf)
            ->sum(DB::raw('COALESCE(paid_amount, total_commission)'));

        return round($base + $adjustments - $paid, 2);
    }
}
