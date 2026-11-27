<?php

namespace App\Http\Controllers;

use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Authorization\SensitiveData;
use App\Domains\Reports\Services\DashboardReportService;
use App\Domains\Reports\Services\InventoryReportService;
use App\Domains\Reports\Services\SalesReportService;
use App\Domains\Reports\DTOs\ReportFilters;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private readonly DashboardReportService $dashboardReport,
        private readonly InventoryService $inventoryService,
        private readonly InventoryReportService $inventoryReport,
        private readonly SalesReportService $salesReport,
    ) {}

    public function index(\Illuminate\Http\Request $request): Response
    {
        $filters = new ReportFilters(
            dateFrom: now()->startOfMonth()->format('Y-m-d'),
            dateTo: now()->format('Y-m-d'),
        );

        $sensitive = app(SensitiveData::class);
        $canViewFinancial = $sensitive->canViewFinancial();
        $viewerId = $canViewFinancial ? null : (int) $request->user()->id;
        $metrics = $this->dashboardReport->today($viewerId);
        $metrics['recent_sales'] = collect($metrics['recent_sales'])
            ->map(fn ($sale) => $sensitive->stripSale($sale->toArray()))
            ->values()
            ->all();

        return Inertia::render('dashboard/Dashboard', [
            'metrics' => $metrics,
            'canViewFinancial' => $canViewFinancial,
            'trend' => $this->dashboardReport->salesTrend(
                now()->subDays(89)->format('Y-m-d'),
                now()->format('Y-m-d'),
                $viewerId,
            ),
            'financial' => $canViewFinancial ? [
                'outstanding_receivables' => round(\App\Models\Sale::where('outstanding_balance', '>', 0)->sum('outstanding_balance')),
                'outstanding_payables' => round(\App\Models\PurchaseBill::where('outstanding_balance', '>', 0)->sum('outstanding_balance')),
                'payment_breakdown' => [
                    'paid' => \App\Models\Sale::where('payment_status', 'paid')->count(),
                    'partial' => \App\Models\Sale::where('payment_status', 'partial')->count(),
                    'unpaid' => \App\Models\Sale::where('payment_status', 'unpaid')->count(),
                ],
            ] : null,
            'inventory' => $canViewFinancial ? $this->inventoryReport->stockSummary(new ReportFilters(perPage: 0)) : null,
            'lowStock' => array_map(
                fn ($product) => $sensitive->stripProduct($product),
                $this->inventoryService->getLowStock(),
            ),
            'profit' => $canViewFinancial ? $this->salesReport->profit($filters) : null,
        ]);
    }

    public function metrics(\Illuminate\Http\Request $request): \Illuminate\Http\JsonResponse
    {
        $sensitive = app(SensitiveData::class);
        $viewerId = $sensitive->canViewFinancial() ? null : (int) $request->user()->id;
        $metrics = $this->dashboardReport->today($viewerId);
        $metrics['recent_sales'] = collect($metrics['recent_sales'])
            ->map(fn ($sale) => $sensitive->stripSale($sale->toArray()))
            ->values()
            ->all();

        return response()->json($metrics);
    }
}
