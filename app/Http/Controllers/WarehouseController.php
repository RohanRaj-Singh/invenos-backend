<?php

namespace App\Http\Controllers;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Authorization\SensitiveData;
use App\Domains\Company\CompanyContext;
use App\Domains\Company\Services\CompanyCapabilityService;
use App\Domains\Company\Services\CompanyScope;
use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Products\Services\ProductQuantityService;
use App\Domains\Products\Services\ProductService;
use App\Domains\Products\Services\ProductUnitService;
use App\Models\Product;
use App\Domains\Reports\DTOs\ReportFilters;
use App\Domains\Reports\Services\InventoryReportService;
use App\Domains\Settings\Services\CompanySettingService;
use App\Domains\Warehouse\Services\TransferService;
use App\Models\InventoryTransaction;
use App\Models\PurchaseBill;
use App\Models\WarehouseProductionEntry;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class WarehouseController extends Controller
{
    public function __construct(
        private readonly InventoryService $inventory,
        private readonly InventoryReportService $reports,
        private readonly ProductService $products,
        private readonly CompanyCapabilityService $capabilities,
        private readonly ProductQuantityService $quantities,
        private readonly CompanySettingService $settings,
        private readonly TransferService $transfers,
    ) {}

    public function index(Request $request): Response
    {
        $company = app(CompanyContext::class)->requireCompany();
        $sensitive = app(SensitiveData::class);
        $permissions = app(AuthorizationService::class);

        // Same period handling as the main dashboard so both pages behave alike.
        $filters = ReportFilters::fromRequest($request);
        $from = $filters->dateFrom ?? now()->startOfMonth()->toDateString();
        $to = $filters->dateTo ?? now()->toDateString();

        // stockReport() reconciles its total with by_category; stockSummary()
        // does not. The dashboard shows both, so they must agree.
        $stockReport = $this->reports->stockReport(new ReportFilters(perPage: 1));
        $canViewFinancial = $permissions->companyAllows($request->user(), $company, 'reports.view_financial');

        $recentMovements = $this->inventory->getMovements(perPage: 8)->items();
        $recentAdjustments = InventoryTransaction::with(['product' => fn ($query) => $query->withArchived()])
            ->whereIn('type', ['adjustment', 'damage', 'consumption'])
            ->orderBy('created_at', 'desc')
            ->limit(6)
            ->get()
            ->toArray();

        $recentPurchases = PurchaseBill::with('supplier')
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get()
            ->toArray();

        $monthStart = now()->startOfMonth();
        $recentProduction = WarehouseProductionEntry::with(['product', 'createdBy'])
            ->orderByDesc('posted_at')
            ->limit(5)
            ->get()
            ->map(fn (WarehouseProductionEntry $entry) => [
                'id' => $entry->id,
                'quantity' => (float) $entry->quantity,
                'stock_unit_name' => app(ProductUnitService::class)->resolveDisplayUnit(
                    $entry->stock_unit_id ?: $entry->product?->base_unit_id,
                ),
                'entered_quantity' => $entry->entered_quantity === null ? null : (float) $entry->entered_quantity,
                'entered_unit_name' => $entry->entered_unit_name,
                'product' => $entry->product?->only(['id', 'name', 'sku']),
            ])
            ->all();
        $productionSummary = [
            'entries_this_month' => WarehouseProductionEntry::where('status', WarehouseProductionEntry::STATUS_POSTED)
                ->whereDate('production_date', '>=', $monthStart)
                ->count(),
            'cost_this_month' => round((float) WarehouseProductionEntry::where('status', WarehouseProductionEntry::STATUS_POSTED)
                ->whereDate('production_date', '>=', $monthStart)
                ->sum('total_cost')),
        ];

        return Inertia::render('warehouse/Dashboard', [
            'period' => ['preset' => $filters->preset, 'from' => $from, 'to' => $to],
            'businessType' => $company->business_type,
            'summary' => $stockReport['summary'] ?? [],
            'by_category' => array_map(
                fn (array $row) => ['label' => $row['category'], 'value' => (float) $row['value']],
                $stockReport['by_category'] ?? [],
            ),
            'movementTrend' => app(\App\Domains\Reports\Services\DashboardReportService::class)
                ->movementTrend($from, $to),
            // base_unit_name is an accessor, so it must be copied out explicitly.
            'low_stock' => array_map(function ($product) use ($sensitive) {
                $row = $sensitive->stripProduct($product);
                $row['base_unit_name'] = $product['base_unit_name'] ?? null;

                return $row;
            }, array_slice($this->inventory->getLowStock(), 0, 8)),
            'recent_movements' => array_map(
                fn ($movement) => $sensitive->stripMovement($movement instanceof \Illuminate\Database\Eloquent\Model ? $movement->toArray() : $movement),
                $recentMovements,
            ),
            'recent_adjustments' => array_map(fn ($movement) => $sensitive->stripMovement($movement), $recentAdjustments),
            'recent_purchases' => array_map(fn ($purchase) => $sensitive->stripPurchase($purchase), $recentPurchases),
            'production_summary' => $productionSummary,
            'recent_production' => $recentProduction,
            'transfer_summary' => $this->capabilities->isEnabled($company, 'warehouse.transfers')
                ? $this->transfers->summary($company)
                : null,
            'can_transfer' => $this->capabilities->isEnabled($company, 'warehouse.transfers')
                && $permissions->companyAllows($request->user(), $company, 'warehouse.transfers.create'),
            'can_adjust' => $permissions->companyAllows($request->user(), $company, 'inventory.adjust_stock'),
            'can_purchase' => $permissions->companyAllows($request->user(), $company, 'purchases.create'),
            'can_produce' => $this->capabilities->isEnabled($company, 'warehouse.production')
                && $permissions->companyAllows($request->user(), $company, 'warehouse.production.view'),
            'can_view_financial' => $canViewFinancial,
            'showMovementChart' => $this->capabilities->isEnabled($company, 'inventory.core'),
            'showCategoryChart' => $canViewFinancial && $this->capabilities->isEnabled($company, 'inventory.core'),
        ]);
    }

    public function reports(Request $request): Response
    {
        $filters = ReportFilters::fromRequest($request->merge(['per_page' => 50]));
        $report = $this->reports->stockReport($filters);

        return Inertia::render('warehouse/Reports', [
            'report' => $report,
            'filters' => $filters->toArray(),
        ]);
    }

    public function adjustments(): Response
    {
        $company = app(CompanyContext::class)->requireCompany();
        $products = $this->products->search(perPage: 500, activeCompanyOnly: true)->items();
        $recent = InventoryTransaction::with(['product' => fn ($query) => $query->withArchived()])
            ->whereIn('type', ['adjustment', 'damage', 'consumption'])
            ->orderBy('created_at', 'desc')
            ->limit(15)
            ->get()
            ->map(fn (InventoryTransaction $movement) => array_merge($movement->toArray(), [
                'unit_name' => $movement->product?->base_unit_name,
            ]))
            ->all();

        return Inertia::render('warehouse/Adjustments', [
            'products' => array_map(fn ($product) => [
                'id' => $product->id,
                'name' => $product->name,
                'sku' => $product->sku,
                'stock_quantity' => (float) $product->stock_quantity,
                'status' => $product->status,
                'base_unit_id' => $product->base_unit_id,
                'base_unit_name' => $product->base_unit_name,
                'average_cost' => $product->average_cost === null ? null : (float) $product->average_cost,
                'units' => $this->quantities->options($product),
            ], $products),
            'recent' => array_map(fn ($movement) => app(SensitiveData::class)->stripMovement($movement), $recent),
            'positiveAdjustmentValuation' => $this->settings->get($company)['accounting']['positive_adjustment_valuation'] ?? 'average',
        ]);
    }

    public function storeAdjustment(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'product_id' => [
                'required', 'integer',
                Rule::exists('products', 'id')
                    ->where('company_id', app(CompanyScope::class)->requireId())
                    ->whereNull('archived_at'),
            ],
            'reason' => ['required', 'in:physical_count,damaged,lost,found,opening_correction,other'],
            'direction' => ['required', 'in:add,remove'],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'unit_key' => ['nullable', 'string', 'max:100'],
            'unit_cost' => ['nullable', 'numeric', 'gt:0'],
            'notes' => ['nullable', 'string', 'max:500'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
        ], [
            'product_id.exists' => 'That product is archived, so its stock cannot be adjusted.',
        ]);

        $company = app(CompanyContext::class)->requireCompany();
        $valuationPolicy = $this->settings->get($company)['accounting']['positive_adjustment_valuation'] ?? 'average';
        $product = Product::withArchived()->findOrFail((int) $data['product_id']);
        $normalized = $this->quantities->normalize($product, (float) $data['quantity'], $data['unit_key'] ?? null);
        $quantity = $normalized['stock_quantity'];
        $isLoss = in_array($data['reason'], ['damaged', 'lost'], true);
        $isPositiveAdd = ! $isLoss && $data['direction'] === 'add';
        $signed = $isLoss || $data['direction'] === 'remove' ? -$quantity : $quantity;
        $type = $isLoss ? 'damage' : 'adjustment';

        if ($isPositiveAdd && $valuationPolicy === 'enter_cost' && empty($data['unit_cost'])) {
            throw ValidationException::withMessages([
                'unit_cost' => 'Enter the acquisition cost per stock unit for this positive adjustment.',
            ]);
        }
        $notes = trim(implode(' — ', array_filter([
            str_replace('_', ' ', $data['reason']),
            $data['notes'] ?? null,
        ])));

        $this->inventory->recordAdjustment(
            productId: (int) $data['product_id'],
            quantity: $signed,
            type: $type,
            notes: $notes !== '' ? $notes : null,
            packagingName: $normalized['entered_unit_name'],
            packagingQuantity: $normalized['entered_quantity'],
            unitCost: $isPositiveAdd && $valuationPolicy === 'enter_cost'
                ? (float) $data['unit_cost']
                : null,
            valuationPolicy: $isPositiveAdd ? $valuationPolicy : null,
            user: $request->user()?->username,
            idempotencyKey: $data['idempotency_key'] ?? null,
        );

        return back()->with('success', 'Stock adjusted successfully.');
    }
}
