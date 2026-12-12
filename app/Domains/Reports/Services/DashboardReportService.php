<?php

namespace App\Domains\Reports\Services;

use App\Domains\Ledger\CashLedgerService;
use App\Models\CompanyProductStock;
use App\Models\Expense;
use App\Models\InventoryTransaction;
use App\Models\PurchaseBill;
use App\Models\ReturnModel;
use App\Models\Sale;
use Illuminate\Support\Carbon;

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
        $cursor = Carbon::parse($from);
        $end = Carbon::parse($to);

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
     * Net cash movement per payment method over a period.
     *
     * Ledger convention: `amount` is always positive and `direction` carries
     * the sign, so a reversal (direction out) subtracts. This reports money
     * moved in the period; "currently collected" is the same net without a
     * start date (from the first row through today), and must not be mixed
     * with a period figure.
     *
     * Built on the cash ledger rather than `sales`, because a sale can be split
     * across methods and only the ledger records what actually moved.
     *
     * @return array<int, array{label: string, value: float}>
     */
    public function paymentMix(string $from, string $to): array
    {
        $rows = app(CashLedgerService::class)
            ->cashQuery()
            ->whereBetween('date', [$from, $to])
            ->selectRaw("method, SUM(CASE WHEN direction = 'in' THEN amount ELSE -amount END) as total")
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
            ->filter(fn (array $row) => abs($row['value']) > 0.00001)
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

        $rows = InventoryTransaction::query()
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
        $cursor = Carbon::parse($from);
        $end = Carbon::parse($to);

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
