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
        $month = now()->format('Y-m');

        $ownSales = fn () => Sale::query()->when($userId !== null, function ($query) use ($userId) {
            $query->where(function ($scoped) use ($userId) {
                $scoped->where('salesman_id', $userId)->orWhere('cashier_id', $userId);
            });
        });

        $todaySales = $ownSales()->whereDate('date', $today)->sum('grand_total');
        $todayReturns = $userId === null
            ? ReturnModel::where('type', 'SALE')
                ->where('status', 'completed')
                ->whereDate('return_date', $today)
                ->sum('grand_total')
            : 0;
        $todayPurchases = $userId === null ? PurchaseBill::whereDate('date', $today)->sum('total_amount') : 0;
        $todayExpenses = $userId === null ? Expense::whereDate('date', $today)->sum('amount') : 0;

        return [
            'today_sales' => round($todaySales),
            'today_returns' => round($todayReturns),
            'today_net_sales' => round($todaySales - $todayReturns),
            'today_purchases' => round($todayPurchases),
            'today_expenses' => round($todayExpenses),
            'month_sales' => round($ownSales()->where('date', 'like', "{$month}%")->sum('grand_total')),
            'month_expenses' => $userId === null ? round(Expense::where('date', 'like', "{$month}%")->sum('amount')) : 0,
            'low_stock_items' => CompanyProductStock::query()
                ->whereIn('status', ['low-stock', 'out-of-stock'])
                ->count(),
            'outstanding_receivables' => round($ownSales()->where('outstanding_balance', '>', 0)->sum('outstanding_balance')),
            'recent_sales' => $ownSales()
                ->with('customer')
                ->orderBy('created_at', 'desc')
                ->limit(5)
                ->get(),
        ];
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
     * Quick comparison: today vs yesterday.
     */
    public function trends(): array
    {
        $today = now()->format('Y-m-d');
        $yesterday = now()->subDay()->format('Y-m-d');

        $todaySales = Sale::whereDate('date', $today)->sum('grand_total');
        $yesterdaySales = Sale::whereDate('date', $yesterday)->sum('grand_total');

        $changePct = $yesterdaySales > 0
            ? round((($todaySales - $yesterdaySales) / $yesterdaySales) * 100, 1)
            : 0;

        return [
            'today_sales' => round($todaySales),
            'yesterday_sales' => round($yesterdaySales),
            'change_pct' => $changePct,
            'trend' => $changePct >= 0 ? 'up' : 'down',
        ];
    }
}
