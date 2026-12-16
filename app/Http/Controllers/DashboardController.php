<?php

namespace App\Http\Controllers;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Authorization\SensitiveData;
use App\Domains\Company\CompanyContext;
use App\Domains\Company\Services\CompanyCapabilityService;
use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Reports\DTOs\ReportFilters;
use App\Domains\Reports\Services\DashboardReportService;
use App\Domains\Reports\Services\InventoryReportService;
use App\Domains\Warehouse\Services\TransferService;
use App\Models\Sale;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private readonly DashboardReportService $dashboardReport,
        private readonly InventoryService $inventoryService,
        private readonly InventoryReportService $inventoryReport,
        private readonly TransferService $transfers,
    ) {}

    public function index(Request $request): Response
    {
        $company = app(CompanyContext::class)->requireCompany();
        $sensitive = app(SensitiveData::class);
        $authorization = app(AuthorizationService::class);
        $capabilities = app(CompanyCapabilityService::class);

        $canViewFinancial = $sensitive->canViewFinancial();
        $canViewCost = $sensitive->canViewProductCost();
        $viewerId = $canViewFinancial ? null : (int) $request->user()->id;

        // One period drives every number on the page, so the selector is real.
        $filters = ReportFilters::fromRequest($request);
        $from = $filters->dateFrom ?? now()->startOfMonth()->toDateString();
        $to = $filters->dateTo ?? now()->toDateString();

        $metrics = $this->dashboardReport->forPeriod($from, $to, $viewerId);
        $metrics['recent_sales'] = collect($metrics['recent_sales'])
            ->map(fn ($sale) => $sensitive->stripSale($sale->toArray()))
            ->values()
            ->all();

        return Inertia::render('dashboard/Dashboard', [
            'period' => ['preset' => $filters->preset, 'from' => $from, 'to' => $to],

            'metrics' => $metrics,

            // Only the fields the page renders. The previous prop shipped the
            // entire catalog and every cost field to financial-only viewers.
            'inventory' => $canViewFinancial ? $this->inventorySummary() : null,

            'receivables' => $canViewFinancial
                ? round((float) Sale::where('outstanding_balance', '>', 0)->sum('outstanding_balance'))
                : null,

            'trend' => $this->dashboardReport->salesTrend($from, $to, $viewerId),

            'paymentMix' => $canViewFinancial ? $this->dashboardReport->paymentMix($from, $to) : [],

            'lowStock' => $this->lowStockRows($sensitive),

            'transferSummary' => $this->transferSummary(),

            'canViewFinancial' => $canViewFinancial,
            'canViewCost' => $canViewCost,

            // capability ∩ permission, resolved server-side so the page never
            // branches on business type.
            'showPaymentMix' => $canViewFinancial
                && $capabilities->isEnabled($company, 'payments.core'),
            'showPurchasesLine' => $canViewFinancial && $viewerId === null,
        ]);
    }

    /**
     * Low-stock rows with the resolved unit name.
     *
     * base_unit_name is an accessor, so it is absent from toArray() unless it is
     * copied out explicitly — the previous page read a `base_unit` key that never
     * existed and always fell back to the literal "units".
     */
    private function lowStockRows(SensitiveData $sensitive, int $limit = 8): array
    {
        return array_map(function ($product) use ($sensitive) {
            $row = $sensitive->stripProduct($product);
            $row['base_unit_name'] = $product['base_unit_name'] ?? null;

            return $row;
        }, array_slice($this->inventoryService->getLowStock(), 0, $limit));
    }

    /**
     * Stock value and category split, using the reconciling formula from
     * stockReport(). stockSummary() uses a different definition of total value,
     * so mixing the two made the total disagree with the category breakdown.
     */
    private function inventorySummary(): array
    {
        $report = $this->inventoryReport->stockReport(new ReportFilters(perPage: 1));

        return [
            'total_value' => (float) ($report['summary']['total_value'] ?? 0),
            'total_products' => (int) ($report['summary']['total_products'] ?? 0),
            'low_stock' => (int) ($report['summary']['low_stock'] ?? 0),
            'out_of_stock' => (int) ($report['summary']['out_of_stock'] ?? 0),
            'by_category' => array_map(
                fn (array $row) => ['label' => $row['category'], 'value' => (float) $row['value']],
                $report['by_category'] ?? [],
            ),
        ];
    }

    /**
     * Transfer counts are only relevant where the transfer module is enabled,
     * so companies without the capability never query transfer tables.
     */
    private function transferSummary(): ?array
    {
        $company = app(CompanyContext::class)->company();

        if ($company === null) {
            return null;
        }

        $capabilities = app(CompanyCapabilityService::class);

        if (! $capabilities->isEnabled($company, 'warehouse.transfers.receive')
            && ! $capabilities->isEnabled($company, 'warehouse.transfers')) {
            return null;
        }

        return $this->transfers->summary($company);
    }

    public function metrics(Request $request): \Illuminate\Http\JsonResponse
    {
        $sensitive = app(SensitiveData::class);
        $viewerId = $sensitive->canViewFinancial() ? null : (int) $request->user()->id;
        $filters = ReportFilters::fromRequest($request);
        $from = $filters->dateFrom ?? now()->startOfMonth()->toDateString();
        $to = $filters->dateTo ?? now()->toDateString();
        $metrics = $this->dashboardReport->forPeriod($from, $to, $viewerId);
        $metrics['recent_sales'] = collect($metrics['recent_sales'])
            ->map(fn ($sale) => $sensitive->stripSale($sale->toArray()))
            ->values()
            ->all();

        return response()->json($metrics);
    }
}
