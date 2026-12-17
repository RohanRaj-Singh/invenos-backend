<?php

namespace App\Domains\Reports\Services;

use App\Domains\Reports\DTOs\ReportFilters;
use App\Models\PurchaseBill;
use App\Models\ReturnModel;

class PurchaseReportService
{
    /**
     * Purchase Register — all purchase bills within date range.
     */
    public function register(ReportFilters $filters): array
    {
        $from = $filters->dateFrom ?? '2000-01-01';
        $to = $filters->dateTo ?? now()->format('Y-m-d');

        // Legacy PRET- rows are supplier return credits, not purchases.
        $base = fn () => PurchaseBill::query()
            ->realPurchases()
            ->whereBetween('date', [$from, $to])
            ->when($filters->contactId, fn($q) => $q->where('supplier_id', $filters->contactId))
            ->when($filters->status, fn($q) => $q->where('payment_status', $filters->status));

        $query = $base()->with('supplier')->orderBy($this->sortable($filters->sortBy), $filters->sortDir);

        // perPage 0 means "everything": paginate(0) would silently fall back to
        // the model default and truncate shared/printed reports.
        $bills = $filters->perPage ? $query->paginate($filters->perPage) : $query->get();

        // One aggregate instead of loading every bill a second time.
        $totals = $base()->selectRaw('
            COUNT(*) as bill_count,
            COALESCE(SUM(total_amount), 0) as total_value,
            COALESCE(SUM(amount_paid), 0) as total_paid
        ')->first();

        $returnsTotal = (float) ReturnModel::where('type', 'PURCHASE')
            ->where('status', 'completed')
            ->whereBetween('return_date', [$from, $to])
            ->when($filters->contactId, fn($q) => $q->where('contact_id', $filters->contactId))
            ->sum('grand_total');

        $returnsTotal += (float) PurchaseBill::query()
            ->legacyReturnCredits()
            ->whereBetween('date', [$from, $to])
            ->when($filters->contactId, fn($q) => $q->where('supplier_id', $filters->contactId))
            ->sum('total_amount');

        $totalValue = (float) $totals->total_value;
        $billCount = (int) $totals->bill_count;

        return [
            'bills' => $filters->perPage ? $bills->items() : $bills,
            'meta' => $filters->perPage ? [
                'current_page' => $bills->currentPage(),
                'last_page' => $bills->lastPage(),
                'per_page' => $bills->perPage(),
                'total' => $bills->total(),
            ] : [
                'current_page' => 1,
                'last_page' => 1,
                'per_page' => $billCount,
                'total' => $billCount,
            ],
            'summary' => [
                'total_purchases' => $billCount,
                'total_value' => round($totalValue),
                'total_paid' => round((float) $totals->total_paid),
                'total_returns' => round($returnsTotal),
                'net_purchases' => round($totalValue - $returnsTotal),
                'average_purchase' => $billCount > 0 ? round($totalValue / $billCount) : 0,
            ],
        ];
    }

    /** Sort input reaches raw orderBy(): allow only real columns. */
    private function sortable(string $column): string
    {
        return in_array($column, [
            'date', 'invoice_ref', 'total_amount', 'amount_paid',
            'outstanding_balance', 'payment_status', 'created_at',
        ], true) ? $column : 'date';
    }

    /**
     * Purchases by Supplier �� aggregated per contact.
     */
    public function bySupplier(ReportFilters $filters): array
    {
        $rows = PurchaseBill::selectRaw('
                supplier_id,
                supplier_name,
                COUNT(*) as bill_count,
                SUM(total_amount) as total_value,
                SUM(amount_paid) as total_paid,
                SUM(discount) as total_discount
            ')
            ->whereBetween('date', [$filters->dateFrom ?? '2000-01-01', $filters->dateTo ?? now()->format('Y-m-d')])
            ->realPurchases()
            ->whereNotNull('supplier_id')
            ->groupBy('supplier_id', 'supplier_name')
            ->orderByDesc('total_value')
            ->get();

        return ['rows' => $rows];
    }

    /**
     * Purchase Returns �� all completed purchase returns in date range.
     */
    public function returns(ReportFilters $filters): array
    {
        $returns = ReturnModel::with(['contact', 'reference', 'reason'])
            ->where('type', 'PURCHASE')
            ->where('status', 'completed')
            ->whereBetween('return_date', [$filters->dateFrom ?? '2000-01-01', $filters->dateTo ?? now()->format('Y-m-d')])
            ->when($filters->contactId, fn($q) => $q->where('contact_id', $filters->contactId))
            ->orderBy('return_date', 'desc')
            ->get();

        return [
            'returns' => $returns,
            'total' => round($returns->sum('grand_total')),
            'count' => $returns->count(),
        ];
    }
}
