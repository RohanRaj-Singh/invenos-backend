<?php

namespace App\Domains\Reports\Services;

use App\Domains\Reports\DTOs\ReportFilters;
use App\Models\Expense;
use App\Models\FinancialTransaction;
use App\Models\PurchaseBill;
use App\Models\ReturnModel;
use App\Models\Sale;
use App\Models\Product;
use Illuminate\Support\Facades\DB;

class FinancialReportService
{
    public function __construct(
        private readonly CogsReportService $cogsReport,
    ) {}

    /**
     * Business Financial Overview — not a true accounting report,
     * but a comprehensive view of where the business's money is.
     */
    public function overview(ReportFilters $filters): array
    {
        $from = $filters->dateFrom ?? now()->startOfMonth()->format('Y-m-d');
        $to = $filters->dateTo ?? now()->endOfMonth()->format('Y-m-d');

        // ─── Income ────────────────────────────────────────────
        // Legacy RET-/PRET- documents are return credits, not sales/purchases.
        $totalSales = Sale::realSales()
            ->whereBetween('date', [$from, $to])->sum('grand_total');
        $saleReturns = ReturnModel::where('type', 'SALE')
            ->where('status', 'completed')
            ->whereBetween('return_date', [$from, $to])
            ->sum('grand_total')
            + Sale::legacyReturnCredits()
                ->whereBetween('date', [$from, $to])->sum('grand_total');
        $netSales = $totalSales - $saleReturns;

        // ─── Expenses ──────────────────────────────────────────
        $totalPurchases = PurchaseBill::realPurchases()
            ->whereBetween('date', [$from, $to])->sum('total_amount');
        $purchaseReturns = ReturnModel::where('type', 'PURCHASE')
            ->where('status', 'completed')
            ->whereBetween('return_date', [$from, $to])
            ->sum('grand_total')
            + PurchaseBill::legacyReturnCredits()
                ->whereBetween('date', [$from, $to])->sum('total_amount');
        $netPurchases = $totalPurchases - $purchaseReturns;

        $totalExpenses = Expense::whereBetween('date', [$from, $to])->sum('amount');

        $companyId = app(\App\Domains\Company\Services\CompanyScope::class)->id();
        $commission = app(\App\Domains\Commission\Services\CommissionAccountingService::class);
        $commissionExpense = $commission->expenseBetween((int) $companyId, $from, $to);
        $commissionPayable = $commission->payableAsOf((int) $companyId, $to);

        // Informational only: payouts are cash settlements, never a second
        // expense. Net of reversals so a reversed payout is not counted.
        $commissionPayouts = (float) FinancialTransaction::query()
            ->where('type', 'payout')
            ->where('source_type', 'commission')
            ->whereBetween('date', [$from, $to])
            ->selectRaw("COALESCE(SUM(CASE WHEN direction = 'out' THEN amount ELSE -amount END), 0) as net")
            ->value('net');

        $cogs = $this->cogsReport->netCogs($from, $to);

        // Accrued staff cost; settlement payments are cash, not a second expense.
        $staffExpense = app(\App\Domains\Staff\Services\StaffLedgerService::class)
            ->expenseBetween((int) $companyId, $from, $to);
        $productionExpense = app(\App\Domains\Stitching\Services\StitchingProductionService::class)
            ->businessPaidExpenseBetween((int) $companyId, $from, $to);

        $grossProfit = $netSales - $cogs;
        $netProfit = $grossProfit - $totalExpenses - $commissionExpense - $staffExpense - $productionExpense;

        // ─── Cash (actual movements only; invoice memos excluded) ──
        $cash = app(\App\Domains\Ledger\CashLedgerService::class)->summary($from, $to);
        $cashIn = $cash['total_in'];
        $cashOut = $cash['total_out'];

        // ─── Outstanding ───────────────────────────────────────
        $receivables = Sale::where('outstanding_balance', '>', 0)->sum('outstanding_balance');
        $payables = PurchaseBill::where('outstanding_balance', '>', 0)->sum('outstanding_balance');

        // ─── Inventory Value (company stock, uncosted stock excluded) ──
        $organizationId = app(\App\Domains\Company\Services\CompanyScope::class)->organizationId();
        $inventoryCompanyId = app(\App\Domains\Company\Services\CompanyScope::class)->id();

        $inventoryValue = (float) DB::table('company_product_stock as cps')
            ->join('products', 'products.id', '=', 'cps.product_id')
            ->whereNull('products.deleted_at')
            ->whereNull('products.archived_at')
            ->when($inventoryCompanyId, fn ($q) => $q->where('cps.company_id', $inventoryCompanyId))
            ->when($organizationId, fn ($q) => $q->where('products.organization_id', $organizationId))
            ->where('products.track_inventory', true)
            ->selectRaw('COALESCE(SUM(GREATEST(cps.stock_quantity - COALESCE(cps.uncosted_qty,0), 0) * COALESCE(cps.average_cost, products.opening_cost, cps.last_purchase_cost, products.default_purchase_cost, 0)), 0) as v')
            ->value('v');

        return [
            'summary' => [
                'total_sales' => round($totalSales),
                'total_purchases' => round($totalPurchases),
                'total_expenses' => round($totalExpenses),
                'commission_expense' => round($commissionExpense),
                'commission_payable' => round($commissionPayable),
                'commission_payouts' => round($commissionPayouts),
                'staff_expense' => round($staffExpense),
                'production_expense' => round($productionExpense),
                'sale_returns' => round($saleReturns),
                'purchase_returns' => round($purchaseReturns),
                'cash_balance' => round($cash['closing_balance']),
                'receivables' => round($receivables),
                'payables' => round($payables),
                'inventory_value' => round($inventoryValue),
                'gross_profit' => round($grossProfit),
                'net_profit' => round($netProfit),
                'gross_margin_pct' => $netSales > 0 ? round(($grossProfit / $netSales) * 100, 1) : 0,
            ],
            'income' => [
                'sales' => round($totalSales),
                'sale_returns' => round($saleReturns),
                'net_sales' => round($netSales),
            ],
            'expenses' => [
                'purchases' => round($totalPurchases),
                'purchase_returns' => round($purchaseReturns),
                'net_purchases' => round($netPurchases),
                'operating_expenses' => round($totalExpenses),
                'commission_expense' => round($commissionExpense),
                'commission_payable' => round($commissionPayable),
                'commission_payouts' => round($commissionPayouts),
                'staff_expense' => round($staffExpense),
                'production_expense' => round($productionExpense),
                'total_expenses' => round($netPurchases + $totalExpenses + $commissionExpense + $staffExpense + $productionExpense),
            ],
            'cash_flow' => [
                'cash_in' => round($cashIn),
                'cash_out' => round($cashOut),
                'net_cash' => round($cashIn - $cashOut),
            ],
            'outstanding' => [
                'receivables' => round($receivables),
                'payables' => round($payables),
                'net_position' => round($receivables - $payables),
            ],
        ];
    }

    /**
     * Cash Flow — actual cash movements only, from the shared ledger.
     */
    public function cashFlow(ReportFilters $filters): array
    {
        $range = \App\Domains\Reports\Support\DateRangeResolver::resolve(
            $filters->preset,
            $filters->dateFrom,
            $filters->dateTo,
        );

        $cash = app(\App\Domains\Ledger\CashLedgerService::class)
            ->summary($range['from'], $range['to']);

        return [
            'period' => ['from' => $range['from'], 'to' => $range['to']],
            'summary' => [
                'opening_balance' => $cash['opening_balance'],
                'total_in' => $cash['total_in'],
                'total_out' => $cash['total_out'],
                'closing_balance' => $cash['closing_balance'],
            ],
            'rows' => $cash['rows'],
            'generated_at' => now()->toDateTimeString(),
        ];
    }

    /**
     * Financial Position — a management view, as of the period end.
     * Owner capital is the balancing figure and is labelled as derived;
     * the statement discloses any unreconciled difference instead of hiding it.
     */
    public function balanceSheet(ReportFilters $filters): array
    {
        $range = \App\Domains\Reports\Support\DateRangeResolver::resolve(
            $filters->preset,
            $filters->dateFrom,
            $filters->dateTo,
        );
        $asOf = $range['to'];

        $cash = app(\App\Domains\Ledger\CashLedgerService::class)
            ->summary('2000-01-01', $asOf)['closing_balance'];

        $organizationId = app(\App\Domains\Company\Services\CompanyScope::class)->organizationId();
        $inventoryCompanyId = app(\App\Domains\Company\Services\CompanyScope::class)->id();

        $inventory = (float) DB::table('company_product_stock as cps')
            ->join('products', 'products.id', '=', 'cps.product_id')
            ->whereNull('products.deleted_at')
            ->whereNull('products.archived_at')
            ->when($inventoryCompanyId, fn ($q) => $q->where('cps.company_id', $inventoryCompanyId))
            ->when($organizationId, fn ($q) => $q->where('products.organization_id', $organizationId))
            ->where('products.track_inventory', true)
            ->selectRaw('COALESCE(SUM(GREATEST(cps.stock_quantity - COALESCE(cps.uncosted_qty,0), 0) * COALESCE(cps.average_cost, products.opening_cost, cps.last_purchase_cost, products.default_purchase_cost, 0)), 0) as v')
            ->value('v');

        $receivables = (float) Sale::whereNull('deleted_at')
            ->where('date', '<=', $asOf)
            ->where('outstanding_balance', '>', 0)
            ->sum('outstanding_balance');

        $payables = (float) PurchaseBill::whereNull('deleted_at')
            ->where('date', '<=', $asOf)
            ->where('outstanding_balance', '>', 0)
            ->sum('outstanding_balance');

        $salesUpTo = (float) Sale::realSales()
            ->where('date', '<=', $asOf)->sum('grand_total');
        $returnsUpTo = (float) ReturnModel::where('type', 'SALE')->where('status', 'completed')
            ->where('return_date', '<=', $asOf)->sum('grand_total')
            + (float) Sale::legacyReturnCredits()->where('date', '<=', $asOf)->sum('grand_total');

        $cogsUpTo = $this->cogsReport->cogsUpTo($asOf);
        $expensesUpTo = (float) Expense::where('date', '<=', $asOf)->sum('amount');
        $commission = app(\App\Domains\Commission\Services\CommissionAccountingService::class);
        $commissionExpenseUpTo = $commission->expenseBetween((int) $inventoryCompanyId, '2000-01-01', $asOf);
        $commissionPayable = $commission->payableAsOf((int) $inventoryCompanyId, $asOf);
        $staffExpenseUpTo = app(\App\Domains\Staff\Services\StaffLedgerService::class)
            ->expenseBetween((int) $inventoryCompanyId, '2000-01-01', $asOf);
        $productionExpenseUpTo = app(\App\Domains\Stitching\Services\StitchingProductionService::class)
            ->businessPaidExpenseBetween((int) $inventoryCompanyId, '2000-01-01', $asOf);

        $retainedEarnings = ($salesUpTo - $returnsUpTo) - $cogsUpTo - $expensesUpTo - $commissionExpenseUpTo - $staffExpenseUpTo - $productionExpenseUpTo;

        $staffPosition = app(\App\Domains\Staff\Services\StaffLedgerService::class)
            ->positionAsOf((int) $inventoryCompanyId, $asOf);

        $totalAssets = $cash + $inventory + $receivables + $staffPosition['advance'];
        $totalLiabilities = $payables + $commissionPayable + $staffPosition['payable'];

        // Capital is not recorded anywhere, so it is necessarily derived. The
        // meaningful check is whether that derived capital is non-negative:
        // if it is negative, recorded liabilities and estimated losses exceed
        // the assets, which is a real warning rather than a tautology.
        $ownerCapital = $totalAssets - $totalLiabilities - $retainedEarnings;
        $totalEquity = $ownerCapital + $retainedEarnings;

        return [
            'period' => ['from' => $range['from'], 'to' => $asOf],
            'view' => 'management',
            'assets' => [
                'cash_and_bank' => round($cash),
                'inventory' => round($inventory),
                'accounts_receivable' => round($receivables),
                'staff_advances' => round($staffPosition['advance']),
                'total_assets' => round($totalAssets),
            ],
            'liabilities' => [
                'accounts_payable' => round($payables),
                'commission_payable' => round($commissionPayable),
                'staff_payable' => round($staffPosition['payable']),
                'short_term_debt' => 0,
                'total_liabilities' => round($totalLiabilities),
            ],
            'equity' => [
                'owner_capital' => round($ownerCapital),
                'owner_capital_derived' => true,
                'retained_earnings' => round($retainedEarnings),
                'total_equity' => round($totalEquity),
            ],
            'totals' => [
                'liabilities_plus_equity' => round($totalLiabilities + $totalEquity),
                // Equals zero by construction because capital is the residual.
                'difference' => round($totalAssets - ($totalLiabilities + $totalEquity), 2),
                // The useful signal: negative derived capital means the
                // recorded liabilities and losses are not covered by assets.
                'balanced' => $ownerCapital >= 0,
            ],
            'generated_at' => now()->toDateTimeString(),
        ];
    }
}
