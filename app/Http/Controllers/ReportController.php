<?php

namespace App\Http\Controllers;

use App\Domains\Reports\DTOs\ReportFilters;
use App\Domains\Reports\Services\ContactReportService;
use App\Domains\Reports\Services\DashboardReportService;
use App\Domains\Reports\Services\ExportService;
use App\Domains\Reports\Services\InventoryReportService;
use App\Domains\Reports\Services\DayBookReportService;
use App\Domains\Reports\Services\FinancialReportService;
use App\Domains\Reports\Services\ProductReportService;
use App\Domains\Reports\Services\PurchaseReportService;
use App\Domains\Reports\Services\SalesReportService;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    public function __construct(
        private readonly SalesReportService $salesReport,
        private readonly PurchaseReportService $purchaseReport,
        private readonly InventoryReportService $inventoryReport,
        private readonly ContactReportService $contactReport,
        private readonly DashboardReportService $dashboardReport,
        private readonly ProductReportService $productReport,
        private readonly DayBookReportService $dayBookReport,
        private readonly FinancialReportService $financialReport,
        private readonly ExportService $export,
        private readonly \App\Domains\Ledger\PartyLedgerService $partyLedger,
    ) {}

    /**
     * Party Statement — derived from the shared party ledger.
     */
    public function party(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        $type = request('party_type') === 'supplier' ? 'supplier' : 'customer';

        $report = null;
        $party = $filters->contactId ? \App\Models\Contact::find($filters->contactId) : null;

        if (! $party && request('party_name')) {
            $party = \App\Models\Contact::query()
                ->where('name', request('party_name'))
                ->whereJsonContains('roles', $type)
                ->first();
        }

        if ($party) {
            $report = $this->partyLedger->statement(
                $party,
                $filters->dateFrom,
                $filters->dateTo,
                $type,
            );
        }

        return Inertia::render('reports/PartyReport', [
            'report' => $report,
            'filters' => array_merge($filters->toArray(), ['party_type' => $type]),
            // Suggestions for the exact-name lookup, so the operator does not
            // have to guess the stored spelling.
            'parties' => \App\Models\Contact::query()->orderBy('name')->get(['id', 'name'])->toArray(),
        ]);
    }

    public function cashFlow(): Response
    {
        $filters = ReportFilters::fromRequest(request());

        return Inertia::render('reports/CashFlowReport', [
            'report' => $this->financialReport->cashFlow($filters),
            'filters' => $filters->toArray(),
        ]);
    }

    public function balanceSheet(): Response
    {
        $filters = ReportFilters::fromRequest(request());

        return Inertia::render('reports/BalanceSheetReport', [
            'report' => $this->financialReport->balanceSheet($filters),
            'filters' => $filters->toArray(),
        ]);
    }

    public function index(): Response
    {
        return Inertia::render('reports/ReportsLanding');
    }

    // ─── Sales Reports ────────────────────────────────────────

    public function salesRegister(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        $company = app(\App\Domains\Company\CompanyContext::class)->requireCompany();
        $report = $this->salesReport->register($filters);
        $topProducts = $this->salesReport->topProducts($filters);
        $byCustomer = $this->salesReport->byCustomer($filters);

        return Inertia::render('reports/SalesReport', [
            'report' => $report,
            'top_products' => $topProducts['products'] ?? [],
            'customer_sales' => $byCustomer['rows'] ?? [],
            'employee_performance' => $this->salesReport->employeePerformance($filters),
            'employees' => $company->users()
                ->wherePivot('status', 'active')
                ->orderBy('name')
                ->get(['users.id', 'users.name', 'users.username'])
                ->map(fn ($user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'username' => $user->username,
                ])
                ->values()
                ->all(),
            'customers' => \App\Models\Contact::query()
                ->whereJsonContains('roles', 'customer')
                ->orderBy('name')
                ->get(['id', 'name'])
                ->toArray(),
            'filters' => $filters->toArray(),
        ]);
    }

    public function salesByCustomer(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        return Inertia::render('reports/CustomerSales', [
            'report' => $this->salesReport->byCustomer($filters),
            'filters' => $filters->toArray(),
        ]);
    }

    public function topProducts(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        return Inertia::render('reports/TopProducts', [
            'report' => $this->salesReport->topProducts($filters),
            'filters' => $filters->toArray(),
        ]);
    }

    // ─── Purchase Reports ─────────────────────────────────────

    public function purchaseRegister(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        return Inertia::render('reports/PurchaseReport', [
            'report' => $this->purchaseReport->register($filters),
            'filters' => $filters->toArray(),
        ]);
    }

    // ─── Inventory Reports ────────────────────────────────────

    public function stockSummary(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        return Inertia::render('reports/StockReport', [
            'report' => $this->inventoryReport->stockReport($filters),
            'categories' => \App\Models\Category::orderBy('name')->get(),
            'filters' => $filters->toArray(),
        ]);
    }

    /**
     * Print view for the Stock Report — renders the full filtered dataset as
     * a professional branded document (mirrors the invoice print flow).
     */
    public function printStock(): Response
    {
        $filters = ReportFilters::fromRequest(request()->merge(['per_page' => 0]));
        return Inertia::render('reports/StockPrint', [
            'report' => $this->inventoryReport->stockReport($filters),
            'document' => app(\App\Domains\Printing\DocumentRenderService::class)->resolveReportContext(),
            'filters' => $filters->toArray(),
        ]);
    }

    public function stockLedger(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        return Inertia::render('reports/StockLedger', [
            'report' => $this->inventoryReport->stockLedger($filters),
            'filters' => $filters->toArray(),
        ]);
    }

    public function lowStock(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        return Inertia::render('reports/LowStockReport', [
            'report' => $this->inventoryReport->lowStock($filters),
            'filters' => $filters->toArray(),
        ]);
    }

    // ─── Contact Reports ──────────────────────────────────────

    public function customerLedger(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        return Inertia::render('reports/CustomerLedger', [
            // No contact selected is a normal empty state, not an exception.
            'report' => $filters->contactId ? $this->contactReport->customerLedger($filters) : null,
            'filters' => $filters->toArray(),
            'customers' => \App\Models\Contact::query()
                ->whereJsonContains('roles', 'customer')
                ->orderBy('name')
                ->get(['id', 'name', 'phone'])
                ->toArray(),
        ]);
    }

    public function supplierLedger(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        return Inertia::render('reports/SupplierLedger', [
            'report' => $filters->contactId ? $this->contactReport->supplierLedger($filters) : null,
            'filters' => $filters->toArray(),
            'suppliers' => \App\Models\Contact::query()
                ->whereJsonContains('roles', 'supplier')
                ->orderBy('name')
                ->get(['id', 'name', 'phone'])
                ->toArray(),
        ]);
    }

    // ─── Day Book ────────────────────────────────────────────

    public function dayBook(): Response
    {
        // DateRangeResolver understands every preset the filter bar offers,
        // including custom ranges. Resolving here again used to silently
        // collapse most presets back to today.
        $filters = ReportFilters::fromRequest(request());

        return Inertia::render('reports/DayBookReport', [
            'report' => $this->dayBookReport->generate($filters),
            'filters' => $filters->toArray(),
        ]);
    }

    // ─── Financial Overview ──────────────────────────────────

    public function financialOverview(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        return Inertia::render('reports/FinancialOverview', [
            'report' => $this->financialReport->overview($filters),
            'filters' => $filters->toArray(),
        ]);
    }

    // ─── Product Ledger ──────────────────────────────────────

    public function productTimeline(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        return Inertia::render('reports/ProductLedger', [
            'report' => $filters->productId ? $this->productReport->timeline($filters) : null,
            'filters' => $filters->toArray(),
            'products' => collect(app(\App\Domains\Products\Services\ProductService::class)->search(perPage: 500)->items())
                ->map(fn ($product) => [
                    'id' => $product->id,
                    'name' => $product->name,
                    'sku' => $product->sku,
                ])
                ->values()
                ->all(),
        ]);
    }

    // ─── Dashboard ────────────────────────────────────────────

    public function dashboard(): \Illuminate\Http\JsonResponse
    {
        return response()->json($this->dashboardReport->today());
    }

    // ─��─ Legacy Compatibility ─────────────────────────────────
    // These methods maintain backward compatibility with existing
    // route patterns. New code should use the domain-specific methods above.

    public function sales(): Response
    {
        return $this->salesRegister();
    }

    public function purchases(): Response
    {
        return $this->purchaseRegister();
    }

    public function inventory(): Response
    {
        return $this->stockSummary();
    }

    public function financial(): Response
    {
        return Inertia::render('reports/FinancialReport', [
            'report' => (new \App\Domains\Reports\Services\ReportService(
                $this->salesReport,
                $this->purchaseReport,
                $this->inventoryReport,
                $this->dashboardReport,
            ))->getFinancialReport(),
        ]);
    }

    public function profit(): Response
    {
        $filters = ReportFilters::fromRequest(request());
        return Inertia::render('reports/PnLReport', [
            'report' => $this->salesReport->profit($filters),
            'filters' => $filters->toArray(),
        ]);
    }

    // ─── Exports ──────────────────────────────────────────────

    public function exportSalesCsv()
    {
        $filters = ReportFilters::fromRequest(request());
        $data = $this->salesReport->register($filters);
        $rows = collect($data['sales'] ?? [])->map(fn($s) => [
            'Invoice' => $s['invoice_number'] ?? '',
            'Date' => $s['date'] ?? '',
            'Customer' => $s['customer']['name'] ?? $s['customer_name'] ?? '',
            'Salesman' => $s['salesman']['name'] ?? 'Unassigned',
            'Cashier' => $s['cashier']['name'] ?? 'Unassigned',
            'Created by' => $s['created_by'] ?? '',
            'Total' => $s['grand_total'] ?? 0,
            'Paid' => $s['amount_paid'] ?? 0,
            'Outstanding' => $s['outstanding_balance'] ?? 0,
            'Status' => $s['payment_status'] ?? '',
        ])->values()->all();
        return $this->export->csv($rows, ['Invoice', 'Date', 'Customer', 'Salesman', 'Cashier', 'Created by', 'Total', 'Paid', 'Outstanding', 'Status'], 'sales-register');
    }

    public function exportPurchasesCsv()
    {
        $filters = ReportFilters::fromRequest(request());
        $data = $this->purchaseReport->register($filters);
        $rows = array_map(fn($b) => [
            'Reference' => $b['invoice_ref'] ?? '',
            'Date' => $b['date'] ?? '',
            'Supplier' => $b['supplier']['name'] ?? $b['supplier_name'] ?? '',
            'Total' => $b['total_amount'] ?? 0,
            'Paid' => $b['amount_paid'] ?? 0,
            'Status' => $b['payment_status'] ?? '',
        ], $data['bills'] ?? []);
        return $this->export->csv($rows, ['Reference', 'Date', 'Supplier', 'Total', 'Paid', 'Status'], 'purchase-register');
    }

    public function exportStockCsv()
    {
        return $this->exportStock('csv');
    }

    public function exportStockExcel()
    {
        return $this->exportStock('excel');
    }

    /**
     * Export the FULL filtered stock dataset (not the current page).
     */
    private function exportStock(string $format)
    {
        $filters = ReportFilters::fromRequest(request()->merge(['per_page' => 0]));
        $data = $this->inventoryReport->stockReport($filters);

        $headers = ['Product', 'SKU', 'Category', 'Unit', 'Stock', 'Threshold', 'Sold', 'Purchased', 'Returns', 'Value', 'Status'];
        $rows = array_map(fn($p) => [
            'Product' => $p['name'] ?? '',
            'SKU' => $p['sku'] ?? '',
            'Category' => $p['category'] ?? '',
            'Unit' => $p['unit'] ?? '',
            'Stock' => $p['stock_quantity'] ?? 0,
            'Threshold' => $p['low_stock_threshold'] ?? 0,
            'Sold' => $p['sold'] ?? 0,
            'Purchased' => $p['purchased'] ?? 0,
            'Returns' => $p['returns'] ?? 0,
            'Value' => $p['value'] ?? 0,
            'Status' => $p['status'] ?? '',
        ], $data['products'] ?? []);

        return $format === 'excel'
            ? $this->export->excel($rows, $headers, 'stock-summary')
            : $this->export->csv($rows, $headers, 'stock-summary');
    }

    public function exportStockLedgerCsv()
    {
        $filters = ReportFilters::fromRequest(request());
        $data = $this->inventoryReport->stockLedger($filters);
        $rows = array_map(fn($m) => [
            'Date' => $m['date'] ?? '',
            'Product' => $m['product']['name'] ?? '',
            'Type' => $m['type'] ?? '',
            'Quantity' => $m['quantity'] ?? 0,
            'Balance' => $m['running_balance'] ?? 0,
            'Reference' => $m['reference'] ?? '',
        ], $data['movements'] ?? []);
        return $this->export->csv($rows, ['Date', 'Product', 'Type', 'Quantity', 'Balance', 'Reference'], 'stock-ledger');
    }

    public function exportLowStockCsv()
    {
        $filters = ReportFilters::fromRequest(request());
        $data = $this->inventoryReport->lowStock($filters);
        $rows = array_map(fn($p) => [
            'Product' => $p['name'] ?? '',
            'SKU' => $p['sku'] ?? '',
            'Stock' => $p['stock_quantity'] ?? 0,
            'Threshold' => $p['low_stock_threshold'] ?? 0,
            'Status' => $p['status'] ?? '',
        ], $data['products'] ?? []);
        return $this->export->csv($rows, ['Product', 'SKU', 'Stock', 'Threshold', 'Status'], 'low-stock');
    }

    public function exportDayBookCsv()
    {
        $filters = ReportFilters::fromRequest(request());
        $data = $this->dayBookReport->generate($filters);
        $rows = array_map(fn($e) => [
            'Date' => $e['date'] ?? '',
            'Time' => $e['time'] ?? '',
            'Type' => $e['type'] ?? '',
            'Reference' => $e['ref'] ?? '',
            'Description' => $e['description'] ?? '',
            'Party' => $e['party'] ?? '',
            'Amount' => $e['amount'] ?? 0,
        ], $data['events'] ?? []);
        return $this->export->csv($rows, ['Date', 'Time', 'Type', 'Reference', 'Description', 'Party', 'Amount'], 'day-book');
    }
}
