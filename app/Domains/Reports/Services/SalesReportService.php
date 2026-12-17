<?php

namespace App\Domains\Reports\Services;

use App\Domains\Reports\DTOs\ReportFilters;
use App\Models\Expense;
use App\Models\FinancialTransaction;
use App\Models\Sale;
use App\Models\ReturnModel;
use App\Models\User;
use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\CompanyContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class SalesReportService
{
    public function __construct(
        private readonly CogsReportService $cogsReport,
    ) {}

    /**
     * Sales Register — all sales within date range, paginated.
     */
    public function register(ReportFilters $filters): array
    {
        $query = $this->salesQuery($filters)
            ->with(['customer', 'salesman:id,name', 'cashier:id,name'])
            ->orderBy($this->sortable($filters->sortBy), $filters->sortDir);

        $sales = $filters->perPage ? $query->paginate($filters->perPage) : $query->get();
        $returnsTotal = $this->returnsTotal($filters);

        // One aggregate instead of loading every sale a second time.
        $totals = $this->salesQuery($filters)->selectRaw('
            COUNT(*) as sale_count,
            COALESCE(SUM(grand_total), 0) as gross,
            COALESCE(SUM(amount_paid), 0) as paid,
            COALESCE(SUM(discount), 0) as discount,
            COALESCE(SUM(outstanding_balance), 0) as outstanding
        ')->first();

        $gross = (float) $totals->gross;
        $count = (int) $totals->sale_count;

        return [
            'sales' => $filters->perPage ? $sales->items() : $sales,
            'meta' => $filters->perPage ? [
                'current_page' => $sales->currentPage(),
                'last_page' => $sales->lastPage(),
                'per_page' => $sales->perPage(),
                'total' => $sales->total(),
            ] : null,
            'summary' => [
                'total_sales' => $count,
                'gross_sales' => round($gross),
                'total_revenue' => round($gross),
                'total_discount' => round((float) $totals->discount),
                'total_paid' => round((float) $totals->paid),
                'total_outstanding' => round((float) $totals->outstanding),
                'total_returns' => round($returnsTotal),
                'net_revenue' => round($gross - $returnsTotal),
                'net_sales' => round($gross - $returnsTotal),
                'average_order' => $count > 0 ? round($gross / $count) : 0,
            ],
        ];
    }

    /**
     * Employee sales performance, grouped by salesman (never created_by).
     * Returns stay visible as a separate figure; they are never new sales.
     */
    public function employeePerformance(ReportFilters $filters): array
    {
        $sales = $this->salesQuery($filters)->get(['id', 'salesman_id', 'grand_total', 'amount_paid', 'outstanding_balance']);
        $saleIds = $sales->pluck('id')->all();

        $returnsBySale = empty($saleIds)
            ? collect()
            : ReturnModel::query()
                ->where('type', 'SALE')
                ->where('status', 'completed')
                ->whereBetween('return_date', [$filters->dateFrom ?? '2000-01-01', $filters->dateTo ?? now()->format('Y-m-d')])
                ->whereIn('reference_id', $saleIds)
                ->selectRaw('reference_id, SUM(grand_total) as total')
                ->groupBy('reference_id')
                ->pluck('total', 'reference_id');

        $groups = $sales->groupBy(fn (Sale $sale) => $sale->salesman_id ?: 0);
        $names = User::withTrashed()
            ->whereIn('id', $groups->keys()->filter()->all())
            ->pluck('name', 'id');

        return $groups
            ->map(function ($rows, $salesmanId) use ($returnsBySale, $names) {
                $gross = (float) $rows->sum('grand_total');
                $returns = (float) $rows->sum(fn (Sale $sale) => (float) ($returnsBySale[$sale->id] ?? 0));
                $net = $gross - $returns;
                $count = $rows->count();

                return [
                    'salesman_id' => (int) $salesmanId ?: null,
                    'employee' => (int) $salesmanId > 0 ? ($names[$salesmanId] ?? 'Unknown employee') : 'Unassigned',
                    'transactions' => $count,
                    'gross_sales' => round($gross),
                    'returns' => round($returns),
                    'net_sales' => round($net),
                    'average_sale' => $count > 0 ? round($gross / $count) : 0,
                    'outstanding' => round((float) $rows->sum('outstanding_balance')),
                ];
            })
            ->sortByDesc('net_sales')
            ->values()
            ->all();
    }

    /** Base query with company visibility and every sales filter. */
    private function salesQuery(ReportFilters $filters): Builder
    {
        // Legacy RET- rows are return credits, not sales. They are counted in
        // returnsTotal() instead so revenue is never netted twice.
        $query = Sale::query()
            ->realSales()
            ->whereBetween('date', [$filters->dateFrom ?? '2000-01-01', $filters->dateTo ?? now()->format('Y-m-d')]);

        $this->applySalesFilters($query, $filters);

        return $query;
    }

    private function applySalesFilters(Builder $query, ReportFilters $filters): void
    {
        $query
            ->when($filters->contactId, fn ($q) => $q->where('customer_id', $filters->contactId))
            ->when($filters->status, fn ($q) => $q->where('payment_status', $filters->status))
            ->when($filters->salesmanId, fn ($q) => $q->where('salesman_id', $filters->salesmanId))
            ->when($filters->cashierId, fn ($q) => $q->where('cashier_id', $filters->cashierId))
            ->when($filters->createdBy, fn ($q) => $q->where('created_by', $filters->createdBy))
            ->when($filters->userId, function ($q) use ($filters) {
                $username = User::query()->whereKey($filters->userId)->value('username');
                $q->where(function ($party) use ($filters, $username) {
                    $party->where('salesman_id', $filters->userId)
                        ->orWhere('cashier_id', $filters->userId)
                        ->when($username !== null, fn ($inner) => $inner->orWhere('created_by', $username));
                });
            });

        $viewer = auth()->user();
        $company = app(CompanyContext::class)->company();

        if ($viewer !== null && $company !== null
            && ! app(AuthorizationService::class)->companyAllows($viewer, $company, 'sales.view_all')) {
            $query->where(function ($scoped) use ($viewer) {
                $scoped->where('salesman_id', $viewer->id)->orWhere('cashier_id', $viewer->id);
            });
        }
    }

    /** Sort input reaches raw orderBy(): allow only real columns. */
    private function sortable(string $column): string
    {
        return in_array($column, [
            'date', 'invoice_number', 'grand_total', 'amount_paid',
            'outstanding_balance', 'payment_status', 'created_at',
        ], true) ? $column : 'date';
    }

    private function returnsTotal(ReportFilters $filters): float
    {
        $query = ReturnModel::query()
            ->where('type', 'SALE')
            ->where('status', 'completed')
            ->whereBetween('return_date', [$filters->dateFrom ?? '2000-01-01', $filters->dateTo ?? now()->format('Y-m-d')])
            ->when($filters->contactId, fn ($q) => $q->where('contact_id', $filters->contactId));

        $this->applyReturnAttribution($query, $filters);

        // Legacy return documents (RET-) predate the returns module. They are
        // credits against a sale, so they belong in the returns total.
        $legacy = Sale::query()
            ->legacyReturnCredits()
            ->whereBetween('date', [$filters->dateFrom ?? '2000-01-01', $filters->dateTo ?? now()->format('Y-m-d')]);
        $this->applySalesFilters($legacy, $filters);

        return (float) $query->sum('grand_total') + (float) $legacy->sum('grand_total');
    }

    private function applyReturnAttribution(Builder $query, ReportFilters $filters): void
    {
        $viewer = auth()->user();
        $company = app(CompanyContext::class)->company();
        $restricted = $viewer !== null && $company !== null
            && ! app(AuthorizationService::class)->companyAllows($viewer, $company, 'sales.view_all');

        if (! $restricted && ! $filters->salesmanId && ! $filters->cashierId && ! $filters->createdBy) {
            return;
        }

        $saleQuery = Sale::query()->select('id');

        if ($restricted) {
            $saleQuery->where(function ($scoped) use ($viewer) {
                $scoped->where('salesman_id', $viewer->id)->orWhere('cashier_id', $viewer->id);
            });
        }

        $saleQuery
            ->when($filters->salesmanId, fn ($q) => $q->where('salesman_id', $filters->salesmanId))
            ->when($filters->cashierId, fn ($q) => $q->where('cashier_id', $filters->cashierId))
            ->when($filters->createdBy, fn ($q) => $q->where('created_by', $filters->createdBy))
            ->when($filters->userId, function ($q) use ($filters) {
                $username = User::query()->whereKey($filters->userId)->value('username');
                $q->where(function ($party) use ($filters, $username) {
                    $party->where('salesman_id', $filters->userId)
                        ->orWhere('cashier_id', $filters->userId)
                        ->when($username !== null, fn ($inner) => $inner->orWhere('created_by', $username));
                });
            });

        $query->whereIn('reference_id', $saleQuery);
    }

    /**
     * Sales by Customer — aggregated per contact.
     */
    public function byCustomer(ReportFilters $filters): array
    {
        $sales = $this->salesQuery($filters)
            ->selectRaw('
                customer_id,
                customer_name,
                COUNT(*) as invoice_count,
                SUM(grand_total) as total_revenue,
                SUM(amount_paid) as total_paid,
                SUM(discount) as total_discount
            ')
            ->whereNotNull('customer_id')
            ->groupBy('customer_id', 'customer_name')
            ->orderByDesc('total_revenue')
            ->get();

        return ['rows' => $sales];
    }

    /**
     * Top Selling Products — aggregated from sale items.
     */
    public function topProducts(ReportFilters $filters): array
    {
        $saleIds = $this->salesQuery($filters)->select('sales.id');

        $products = DB::table('sale_items')
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->whereNull('sales.deleted_at')
            ->whereIn('sales.id', $saleIds)
            ->select(
                'sale_items.product_id',
                'sale_items.product_name',
                DB::raw('SUM(sale_items.base_quantity) as total_qty'),
                DB::raw('SUM(sale_items.total) as total_revenue'),
                DB::raw('COUNT(DISTINCT sales.id) as invoice_count')
            )
            ->groupBy('sale_items.product_id', 'sale_items.product_name')
            ->orderByDesc('total_revenue')
            ->limit(50)
            ->get();

        return ['products' => $products];
    }

    /**
     * Sale Returns — all completed sale returns in date range.
     */
    public function returns(ReportFilters $filters): array
    {
        $query = ReturnModel::with(['contact', 'reference', 'reason'])
            ->where('type', 'SALE')
            ->where('status', 'completed')
            ->whereBetween('return_date', [$filters->dateFrom ?? '2000-01-01', $filters->dateTo ?? now()->format('Y-m-d')])
            ->when($filters->contactId, fn($q) => $q->where('contact_id', $filters->contactId));

        $this->applyReturnAttribution($query, $filters);

        $returns = $query->orderBy('return_date', 'desc')->get();

        return [
            'returns' => $returns,
            'total' => round($returns->sum('grand_total')),
            'count' => $returns->count(),
        ];
    }

    /**
     * Net Sales — gross sales minus returns.
     */
    public function netSales(ReportFilters $filters): array
    {
        $gross = $this->salesQuery($filters)->sum('grand_total');
        $returns = $this->returnsTotal($filters);

        return [
            'gross_sales' => round($gross),
            'returns' => round($returns),
            'net_sales' => round($gross - $returns),
        ];
    }

    /**
     * Profit Report — revenue, COGS (from actual cost data), gross margin.
     */
    public function profit(ReportFilters $filters): array
    {
        $from = $filters->dateFrom ?? '2000-01-01';
        $to = $filters->dateTo ?? now()->format('Y-m-d');

        // Same filters (and own-sales restriction) as every other sales report.
        $grossRevenue = (float) $this->salesQuery($filters)->sum('grand_total');
        $returns = $this->returnsTotal($filters);
        $netRevenue = $grossRevenue - $returns;

        $cogs = $this->cogsReport->netCogs($from, $to);
        $companyId = app(\App\Domains\Company\Services\CompanyScope::class)->id();

        $grossProfit = $netRevenue - $cogs;
        $margin = $netRevenue > 0 ? round(($grossProfit / $netRevenue) * 100, 1) : 0;

        $totalExpenses = (float) Expense::whereBetween('date', [$from, $to])->sum('amount');

        $commissionExpense = app(\App\Domains\Commission\Services\CommissionAccountingService::class)
            ->expenseBetween((int) $companyId, $from, $to);

        // Informational only: payout rows are cash settlements, not a second
        // expense. Net of reversals (a reversed payout is an inflow row).
        $commissionPayouts = (float) FinancialTransaction::query()
            ->where('type', 'payout')
            ->where('source_type', 'commission')
            ->whereBetween('date', [$from, $to])
            ->selectRaw("COALESCE(SUM(CASE WHEN direction = 'out' THEN amount ELSE -amount END), 0) as net")
            ->value('net');

        // Accrued staff cost (earned salary/production/commission). Payments
        // are settlements, so they are never added as a second expense.
        $staffExpense = app(\App\Domains\Staff\Services\StaffLedgerService::class)
            ->expenseBetween((int) $companyId, $from, $to);

        // Shop-paid production costs; worker-paid ones are already in the
        // staff expense above.
        $productionExpense = app(\App\Domains\Stitching\Services\StitchingProductionService::class)
            ->businessPaidExpenseBetween((int) $companyId, $from, $to);

        $netProfit = $grossProfit - $totalExpenses - $commissionExpense - $staffExpense - $productionExpense;

        // Bill-wise profit per invoice, net of completed returns. COGS is
        // fetched for all sales in two grouped queries, not two per sale.
        $sales = $this->salesQuery($filters)
            ->orderBy($this->sortable($filters->sortBy), $filters->sortDir)
            ->get();
        $cogsBySale = $this->cogsReport->netCogsBySale($sales->pluck('id')->all());

        $billWise = $sales
            ->map(function ($sale) use ($cogsBySale) {
                $cost = (float) ($cogsBySale[$sale->id] ?? 0);
                $netSaleRevenue = max(0, (float) $sale->grand_total - (float) $sale->return_total);
                return [
                    'id' => $sale->id,
                    'invoice_number' => $sale->invoice_number,
                    'date' => $sale->date,
                    'customer_name' => $sale->customer_name ?? 'Walk-in',
                    'revenue' => round($netSaleRevenue),
                    'cogs' => round($cost),
                    'profit' => round($netSaleRevenue - $cost),
                    'margin_pct' => $netSaleRevenue > 0 ? round(($netSaleRevenue - $cost) / $netSaleRevenue * 100, 1) : 0,
                    'returned' => (float) $sale->return_total > 0,
                ];
            });

        return [
            'revenue' => round($grossRevenue),
            'sale_returns' => round($returns),
            'net_revenue' => round($netRevenue),
            'cogs' => round($cogs),
            'gross_profit' => round($grossProfit),
            'gross_margin_pct' => $margin,
            'total_expenses' => round($totalExpenses),
            'commission_expense' => round($commissionExpense),
            'commission_payouts' => round($commissionPayouts),
            'staff_expense' => round($staffExpense),
            'production_expense' => round($productionExpense),
            'net_profit' => round($netProfit),
            'bill_wise' => $billWise,
        ];
    }
}
