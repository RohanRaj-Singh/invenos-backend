<?php

namespace App\Http\Controllers;

use App\Domains\Authorization\SensitiveData;
use App\Domains\Products\DTOs\CreateProductData;
use App\Domains\Products\Services\PackagingDerivationEngine;
use App\Domains\Products\Services\ProductService;
use App\Domains\Products\Services\ProductUnitService;
use App\Http\Requests\Products\CreateProductRequest;
use App\Http\Requests\Products\UpdateProductRequest;
use App\Services\Lifecycle\RecordLifecycleService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function __construct(
        private readonly ProductService $productService,
        private readonly PackagingDerivationEngine $derivationEngine,
        private readonly RecordLifecycleService $lifecycle,
        private readonly ProductUnitService $productUnitService,
    ) {}

    public function index(): Response
    {
        $search = request('search', '');
        $categoryId = request('category_id') ? (int) request('category_id') : null;

        $products = $this->productService->search(
            query: $search,
            categoryId: $categoryId,
            perPage: 25,
        );

        return Inertia::render('inventory/ProductList', [
            'products' => $products->items(),
            'categories' => $this->productService->allCategories(),
            'meta' => [
                'current_page' => $products->currentPage(),
                'last_page' => $products->lastPage(),
                'per_page' => $products->perPage(),
                'total' => $products->total(),
            ],
            'filters' => ['search' => $search, 'category_id' => $categoryId],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('inventory/CreateProduct', [
            'categories' => $this->productService->allCategories(),
            'products' => $this->productService->search(perPage: 999)->items(),
            'generated_sku' => $this->productService->generateSku(''),
        ]);
    }

    public function store(CreateProductRequest $request): RedirectResponse|JsonResponse
    {
        $validated = $request->validated();

        // Inline creation sends only a name; derive the SKU from it so a cashier
        // never has to invent one mid-sale.
        if (blank($validated['sku'] ?? null)) {
            $validated['sku'] = $this->productService->generateSku((string) $validated['name']);
        }

        $data = CreateProductData::fromRequest($validated);

        // Ensure unique barcode — append suffix if collision
        if ($data->barcode && \App\Models\Product::withTrashed()->where('barcode', $data->barcode)->exists()) {
            $base = $data->barcode;
            $n = 1;
            while (\App\Models\Product::withTrashed()->where('barcode', $base . '-' . $n)->exists()) {
                $n++;
            }
            $data = new \App\Domains\Products\DTOs\CreateProductData(
                name: $data->name,
                sku: $data->sku,
                barcode: $base . '-' . $n,
                categoryId: $data->categoryId,
                description: $data->description,
                baseUnitId: $data->baseUnitId,
                trackInventory: $data->trackInventory,
                lowStockThreshold: $data->lowStockThreshold,
                stockQuantity: $data->stockQuantity,
                defaultPurchaseCost: $data->defaultPurchaseCost,
                supplierName: $data->supplierName,
                location: $data->location,
                createdBy: $data->createdBy,
                sellingUnits: $data->sellingUnits,
                purchaseConfig: $data->purchaseConfig,
            );
        }

        // Ensure unique SKU — append suffix if collision
        if (\App\Models\Product::withTrashed()->withArchived()->where('sku', $data->sku)->exists()) {
            $base = $data->sku;
            $n = 1;
            while (\App\Models\Product::withTrashed()->withArchived()->where('sku', $base . '-' . $n)->exists()) {
                $n++;
            }
            $data = new \App\Domains\Products\DTOs\CreateProductData(
                name: $data->name,
                sku: $base . '-' . $n,
                barcode: $data->barcode,
                categoryId: $data->categoryId,
                description: $data->description,
                baseUnitId: $data->baseUnitId,
                trackInventory: $data->trackInventory,
                lowStockThreshold: $data->lowStockThreshold,
                stockQuantity: $data->stockQuantity,
                defaultPurchaseCost: $data->defaultPurchaseCost,
                supplierName: $data->supplierName,
                location: $data->location,
                createdBy: $data->createdBy,
                sellingUnits: $data->sellingUnits,
                purchaseConfig: $data->purchaseConfig,
            );
        }

        $product = $this->productService->create($data);

        // Rule 1: offer every new company product to the organization catalog as
        // a template, unless the user opted out or lacks publish permission.
        if ($request->boolean('add_to_catalog', true)) {
            app(\App\Domains\Products\Services\ProductPublishService::class)
                ->publishOnCreate($product, $request->user());
        }

        // Inline creation (POS / Purchase Bill): return a record the caller can
        // put straight into its product list and add to the cart. Stock is
        // untouched because no stock_quantity is sent; the default selling unit
        // is included because both screens need it to price a line.
        if ($request->wantsJson()) {
            app(\App\Domains\Inventory\Services\CompanyStockService::class)->hydrate($product);
            $product = $product->load('sellingUnits');

            return response()->json([
                'product' => [
                    'id' => $product->id,
                    'name' => $product->name,
                    'sku' => $product->sku,
                    'barcode' => $product->barcode,
                    'base_unit_id' => $product->base_unit_id,
                    'category_id' => $product->category_id,
                    'stock_quantity' => (float) $product->stock_quantity,
                    'default_purchase_cost' => $product->default_purchase_cost !== null
                        ? (float) $product->default_purchase_cost
                        : null,
                    'selling_units' => $product->sellingUnits->map(fn ($unit) => [
                        'id' => $unit->id,
                        'name' => $unit->name,
                        'unit_id' => $unit->unit_id,
                        'quantity' => (float) $unit->quantity,
                        'sale_price' => (float) $unit->sale_price,
                        'is_default' => (bool) $unit->is_default,
                    ])->values()->all(),
                ],
            ], 201);
        }

        if ($request->boolean('_stay')) {
            return redirect()->route('inventory.create')
                ->with('success', "{$product->name} saved ✓");
        }

        return redirect()->route('inventory.show', $product->id)
            ->with('success', 'Product created successfully.');
    }

    public function show(int $id): Response
    {
        $product = $this->productService->get($id);
        $sensitive = app(SensitiveData::class);

        $movements = \App\Models\InventoryTransaction::with(['product' => fn ($q) => $q->withArchived()])
            ->where('product_id', $id)
            ->orderBy('created_at', 'desc')
            ->take(20)
            ->get()
            ->toArray();

        $purchasesQuery = \App\Models\PurchaseBillItem::with('purchaseBill.supplier')
            ->where('product_id', $id)
            ->whereHas('purchaseBill')
            ->orderBy('created_at', 'desc')
            ->take(20);

        $salesQuery = \App\Models\SaleItem::with('sale.customer')
            ->where('product_id', $id)
            ->whereHas('sale');

        if (! $sensitive->canViewPurchases()) {
            $purchasesQuery->whereRaw('1 = 0');
        }

        if (! $sensitive->canViewSales()) {
            $salesQuery->whereRaw('1 = 0');
        } elseif (! $sensitive->canViewAllSales()) {
            $viewerId = (int) request()->user()->id;
            $salesQuery->whereHas('sale', function ($query) use ($viewerId) {
                $query->where('salesman_id', $viewerId)->orWhere('cashier_id', $viewerId);
            });
        }

        $blocker = app(\App\Policies\Lifecycle\ProductPolicy::class)->deleteBlocker($product);

        $company = app(\App\Domains\Company\CompanyContext::class)->company();
        $canViewProduction = $company !== null
            && app(\App\Domains\Company\Services\CompanyCapabilityService::class)->isEnabled($company, 'warehouse.production')
            && app(\App\Domains\Authorization\AuthorizationService::class)->companyAllows(request()->user(), $company, 'warehouse.production.view');
        $canCreateProduction = $canViewProduction
            && app(\App\Domains\Authorization\AuthorizationService::class)->companyAllows(request()->user(), $company, 'warehouse.production.create')
            && ! $product->isArchived();

        $productionEntries = $canViewProduction
            ? \App\Models\WarehouseProductionEntry::with('createdBy')
                ->where('product_id', $id)
                ->orderByDesc('production_date')
                ->orderByDesc('id')
                ->limit(50)
                ->get()
            : collect();
        $latestPosted = $canViewProduction
            ? \App\Models\WarehouseProductionEntry::where('product_id', $id)
                ->where('status', 'posted')
                ->orderByDesc('production_date')
                ->orderByDesc('id')
                ->first()
            : null;

        $productionSummary = [
            'total_entries' => $canViewProduction
                ? \App\Models\WarehouseProductionEntry::where('product_id', $id)->count()
                : 0,
            'total_quantity' => $canViewProduction
                ? (float) \App\Models\WarehouseProductionEntry::where('product_id', $id)
                    ->where('status', 'posted')
                    ->sum('quantity')
                : 0,
            'last_production_date' => $latestPosted?->production_date?->format('Y-m-d'),
            'latest_unit_cost' => $latestPosted?->unit_cost,
            'stock_unit_name' => $product->base_unit_name,
        ];

        return Inertia::render('inventory/ProductDetails', [
            'product' => $sensitive->stripProduct($product->toArray()),
            'movements' => array_map(fn ($movement) => $sensitive->stripMovement($movement), $movements),
            'purchases' => array_map(fn ($purchase) => $sensitive->stripPurchaseItem($purchase), $purchasesQuery->get()->toArray()),
            'sales' => array_map(fn ($sale) => $sensitive->stripSaleItem($sale), $salesQuery->get()->toArray()),
            'production' => [
                'can_view' => $canViewProduction,
                'can_create' => $canCreateProduction,
                'summary' => $productionSummary,
                'entries' => $productionEntries->map(fn (\App\Models\WarehouseProductionEntry $entry) => [
                    'id' => $entry->id,
                    'entry_number' => $entry->entry_number,
                    'production_date' => $entry->production_date?->format('Y-m-d'),
                    'quantity' => (float) $entry->quantity,
                    'entered_quantity' => $entry->entered_quantity,
                    'entered_unit_name' => $entry->entered_unit_name,
                    'total_cost' => (float) $entry->total_cost,
                    'unit_cost' => (float) $entry->unit_cost,
                    'status' => $entry->status,
                    'created_by' => $entry->createdBy?->name,
                ])->all(),
            ],
            'lifecycle' => [
                'can_delete' => $blocker === null,
                'delete_blocker' => $blocker,
                'can_archive' => ! $product->isArchived(),
                'can_unarchive' => $product->isArchived(),
            ],
        ]);
    }

    public function edit(int $id): Response
    {
        $product = $this->productService->get($id);

        return Inertia::render('inventory/EditProduct', [
            'product' => $product->toArray(),
            'categories' => $this->productService->allCategories(),
            'products' => $this->productService->search(perPage: 999)->items(),
        ]);
    }

    public function update(UpdateProductRequest $request, int $id): RedirectResponse
    {
        $product = $this->productService->get($id);
        $requestedUnit = $request->input('base_unit_id');

        // Changing the unit on a product that already holds stock would
        // reinterpret every existing quantity and cost. Block it until stock is
        // zeroed through a proper adjustment.
        if ($requestedUnit
            && $requestedUnit !== ($product->base_unit_id ?: 'piece')
            && abs((float) $product->stock_quantity) > 0.0000001) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'base_unit_id' => 'This product still has stock. Adjust it to zero before changing the unit.',
            ]);
        }

        // The product belongs to this company, so the whole definition is editable.
        $product = $this->productService->update($id, $request->validated());

        return redirect()->route('inventory.show', $product->id)
            ->with('success', 'Product updated successfully.');
    }

    public function destroy(int $id): RedirectResponse
    {
        $this->authorize('catalog.manage');

        $product = \App\Models\Product::withArchived()->findOrFail($id);
        $reason = request('reason', 'No reason provided');

        try {
            $this->lifecycle->delete($product, $reason, auth()->user());
            return redirect()->route('inventory.index')
                ->with('success', "Product '{$product->name}' moved to the Recycle Bin.");
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function archive(int $id): RedirectResponse
    {
        $this->authorize('catalog.manage');

        $product = \App\Models\Product::withArchived()->findOrFail($id);
        $reason = request('reason', 'No reason provided');

        try {
            $this->lifecycle->archive($product, $reason, auth()->user());
            return redirect()->route('inventory.show', $product->id)
                ->with('success', "Product '{$product->name}' archived.");
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function unarchive(int $id): RedirectResponse
    {
        $this->authorize('catalog.manage');
        $product = \App\Models\Product::withArchived()->findOrFail($id);
        $reason = request('reason', 'No reason provided');

        try {
            $this->lifecycle->unarchive($product, $reason, auth()->user());
            return redirect()->route('inventory.show', $product->id)
                ->with('success', "Product '{$product->name}' is active again.");
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function generateSku(): \Illuminate\Http\JsonResponse
    {
        $name = request('name', '');
        $sku = $this->productService->generateSku($name);
        return response()->json(['sku' => $sku]);
    }

    /**
     * Preview derived selling units from packaging levels without persisting.
     * Used by the frontend packaging builder to show real-time preview.
     */
    public function previewPackaging(): JsonResponse
    {
        $data = request()->validate([
            'packaging' => 'required|array',
            'packaging.*.container_unit_id' => 'required|integer|exists:product_units,id',
            'packaging.*.contains_unit_id' => 'required|integer|exists:product_units,id',
            'packaging.*.quantity' => 'required|numeric|min:0.01',
            'packaging.*.level' => 'required|integer|min:1',
        ]);

        $preview = $this->derivationEngine->preview($data['packaging']);

        return response()->json([
            'success' => true,
            'data' => $preview->values(),
        ]);
    }

    /**
     * List all product units (for autocomplete).
     */
    public function productUnits(): JsonResponse
    {
        $query = \App\Models\ProductUnit::query()->orderBy('name');

        if ($search = trim((string) request('search', ''))) {
            $query->where('name', 'like', "%{$search}%");
        }

        return response()->json([
            'success' => true,
            'data' => $query->get(['id', 'name']),
        ]);
    }

    /**
     * Get custom measurement options for a base unit.
     * This is the server-authoritative source — frontend never computes this.
     */
    public function measurementOptions(): JsonResponse
    {
        $baseUnitId = request('base_unit_id', 'piece');
        $options = $this->productUnitService->getMeasurementOptions($baseUnitId);

        return response()->json([
            'success' => true,
            'data' => $options,
        ]);
    }
}
