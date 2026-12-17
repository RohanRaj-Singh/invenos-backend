<?php

namespace App\Domains\Reports\Services;

use App\Models\CompanyProductStock;
use App\Models\Expense;
use App\Models\PurchaseBill;
use App\Models\ReturnModel;
use App\Models\Sale;

class DashboardReportService
{

    /**
     * Today's summary metrics.
     *
     * When a user id is supplied, sales/receivable figures are limited to that
     * user's own sales and company-wide purchase/expense figures are omitted.
     * Used for roles without financial-report permission.
     */
    public function today(?int $userId = null): array
    {
        $today = now()->format('Y-m-d');
        $summary = $this->periodSummary($today, $today, $userId);

        return [
            'today_sales' => $summary['sales'],
            'today_returns' => $summary['returns'],
            'today_net_sales' => $summary['net_sales'],
            'today_purchases' => $summary['purchases'],
            'today_expenses' => $summary['expenses'],
            // whereBetween keeps the date index usable; a LIKE '%' pattern does not.
            'month_sales' => round($this->ownSales($userId)->whereBetween('date', [
                now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString(),
            ])->sum('grand_total')),
            'month_expenses' => $userId === null ? round(Expense::whereBetween('date', [
                now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString(),
            ])->sum('amount')) : 0,
            'low_stock_items' => $this->lowStockCount(),
            'outstanding_receivables' => round($this->ownSales($userId)->where('outstanding_balance', '>', 0)->sum('outstanding_balance')),
            'recent_sales' => $this->recentSales($today, $today, $userId),
        ];
    }

    /**
     * Summary metrics for an arbitrary period.
     *
     * The dashboard's period selector drives these; keeping them identical to
     * today()'s shape would have hidden the fact that they were always today.
     */
    public function forPeriod(string $from, string $to, ?int $userId = null): array
    {
        $summary = $this->periodSummary($from, $to, $userId);

        return [
            'sales' => $summary['sales'],
            'returns' => $summary['returns'],
            'net_sales' => $summary['net_sales'],
            'purchases' => $summary['purchases'],
            'expenses' => $summary['expenses'],
            'low_stock_items' => $this->lowStockCount(),
            'outstanding_receivables' => round($this->ownSales($userId)->where('outstanding_balance', '>', 0)->sum('outstanding_balance')),
            'recent_sales' => $this->recentSales($from, $to, $userId),
        ];
    }

    private function ownSales(?int $userId)
    {
        // Legacy RET- rows are return credits, not sales.
        return Sale::query()->realSales()
            ->when($userId !== null, function ($query) use ($userId) {
            $query->where(function ($scoped) use ($userId) {
                $scoped->where('salesman_id', $userId)->orWhere('cashier_id', $userId);
            });
        });
    }

    /** @return array{sales: float, returns: float, net_sales: float, purchases: float, expenses: float} */
    private function periodSummary(string $from, string $to, ?int $userId): array
    {
        $sales = $this->ownSales($userId)->whereBetween('date', [$from, $to])->sum('grand_total');
        $returns = $userId === null
            ? ReturnModel::where('type', 'SALE')
                ->where('status', 'completed')
                ->whereBetween('return_date', [$from, $to])
                ->sum('grand_total')
                + Sale::legacyReturnCredits()
                    ->whereBetween('date', [$from, $to])
                    ->sum('grand_total')
            : 0;
        $purchases = $userId === null
            ? PurchaseBill::realPurchases()->whereBetween('date', [$from, $to])->sum('total_amount')
            : 0;
        $expenses = $userId === null ? Expense::whereBetween('date', [$from, $to])->sum('amount') : 0;

        return [
            'sales' => round((float) $sales),
            'returns' => round((float) $returns),
            'net_sales' => round((float) $sales - (float) $returns),
            'purchases' => round((float) $purchases),
            'expenses' => round((float) $expenses),
        ];
    }

    private function lowStockCount(): int
    {
        // Same population as the low-stock report: archived products are
        // hidden everywhere, so they must not be counted here either.
        return CompanyProductStock::query()
            ->join('products', 'products.id', '=', 'company_product_stock.product_id')
            ->whereNull('products.archived_at')
            ->whereNull('products.deleted_at')
            ->whereIn('company_product_stock.status', ['low-stock', 'out-of-stock'])
            ->count();
    }

    private function recentSales(string $from, string $to, ?int $userId)
    {
        return $this->ownSales($userId)
            ->with('customer')
            ->whereBetween('date', [$from, $to])
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get();
    }

    /**
     * Daily sales and purchase totals for the dashboard chart.
     *
     * A non-null user id limits sales to that user's attributed or collected
     * sales, and hides company-wide purchase figures.
     *
     * @return array<int, array{date: string, sales: float, purchases: float}>
     */
    public function salesTrend(string $from, string $to, ?int $userId = null): array
    {
        $sales = Sale::query()
            ->realSales()
            ->when($userId !== null, function ($query) use ($userId) {
                $query->where(function ($scoped) use ($userId) {
                    $scoped->where('salesman_id', $userId)->orWhere('cashier_id', $userId);
                });
            })
            ->whereBetween('date', [$from, $to])
            ->selectRaw('DATE(date) as day, SUM(grand_total) as total')
            ->groupByRaw('DATE(date)')
            ->pluck('total', 'day');

        $purchases = $userId === null
            ? PurchaseBill::query()
                ->realPurchases()
                ->whereBetween('date', [$from, $to])
                ->selectRaw('DATE(date) as day, SUM(total_amount) as total')
                ->groupByRaw('DATE(date)')
                ->pluck('total', 'day')
            : collect();

        $rows = [];
        $cursor = \Illuminate\Support\Carbon::parse($from);
        $end = \Illuminate\Support\Carbon::parse($to);

        while ($cursor->lte($end)) {
            $day = $cursor->format('Y-m-d');
            $rows[] = [
                'date' => $day,
                'sales' => round((float) ($sales[$day] ?? 0), 2),
                'purchases' => round((float) ($purchases[$day] ?? 0), 2),
            ];
            $cursor->addDay();
        }

        return $rows;
    }

    /**
     * Cash collected per payment method over a period.
     *
     * Built on the cash ledger rather than `sales`, because a sale can be split
     * across methods and only the ledger records what actually moved.
     *
     * @return array<int, array{label: string, value: float}>
     */
    public function paymentMix(string $from, string $to): array
    {
        $rows = app(\App\Domains\Ledger\CashLedgerService::class)
            ->cashQuery()
            ->where('direction', 'in')
            ->whereBetween('date', [$from, $to])
            ->selectRaw('method, SUM(amount) as total')
            ->groupBy('method')
            ->pluck('total', 'method');

        $labels = [
            'cash' => 'Cash',
            'card' => 'Card',
            'transfer' => 'Bank transfer',
            'easypaisa' => 'Easypaisa',
            'jazzcash' => 'JazzCash',
        ];

        return $rows
            ->map(fn ($total, $method) => [
                'label' => $labels[$method] ?? ucfirst((string) $method),
                'value' => round((float) $total, 2),
            ])
            ->filter(fn (array $row) => $row['value'] > 0)
            ->sortByDesc('value')
            ->values()
            ->all();
    }

    /**
     * Stock in vs stock out per day, for the warehouse dashboard.
     *
     * Uses the same sign convention as InventoryReportService::stockMovement():
     * sale and return movements are stored signed, so the chart reports the
     * absolute outflow rather than a negative bar.
     *
     * @return array<int, array{date: string, in: float, out: float}>
     */
    public function movementTrend(string $from, string $to): array
    {
        $inTypes = ['purchase', 'sale-return', 'production', 'transfer-in'];
        $outTypes = ['sale', 'purchase-return', 'damage', 'consumption', 'transfer-out'];

        $rows = \App\Models\InventoryTransaction::query()
            ->whereBetween('date', [$from, $to])
            ->selectRaw('DATE(date) as day, type, SUM(quantity) as total')
            ->groupByRaw('DATE(date), type')
            ->get();

        $byDay = [];

        foreach ($rows as $row) {
            $day = (string) $row->day;
            $quantity = (float) $row->total;

            if (in_array($row->type, $inTypes, true)) {
                $byDay[$day]['in'] = ($byDay[$day]['in'] ?? 0) + abs($quantity);
            } elseif (in_array($row->type, $outTypes, true)) {
                $byDay[$day]['out'] = ($byDay[$day]['out'] ?? 0) + abs($quantity);
            } elseif ($row->type === 'adjustment') {
                // Adjustments move either way; fold them into the matching side.
                $key = $quantity >= 0 ? 'in' : 'out';
                $byDay[$day][$key] = ($byDay[$day][$key] ?? 0) + abs($quantity);
            }
        }

        $series = [];
        $cursor = \Illuminate\Support\Carbon::parse($from);
        $end = \Illuminate\Support\Carbon::parse($to);

        while ($cursor->lte($end)) {
            $day = $cursor->format('Y-m-d');
            $series[] = [
                'date' => $day,
                'in' => round($byDay[$day]['in'] ?? 0, 2),
                'out' => round($byDay[$day]['out'] ?? 0, 2),
            ];
            $cursor->addDay();
        }

        return $series;
    }
}
