<?php

namespace App\Http\Controllers;

use App\Domains\Authorization\SensitiveData;
use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Company\CompanyContext;
use App\Domains\Products\Services\ProductService;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class InventoryController extends Controller
{
    /** Allowlisted page sizes — prevents unbounded per_page values. */
    private const PAGE_SIZES = [10, 25, 50, 100, 250];

    public function __construct(
        private readonly InventoryService $inventoryService,
        private readonly ProductService $productService,
    ) {}

    public function index(): Response
    {
        $search = request('search', '');
        $status = (string) request('status', '');
        if (! in_array($status, ['', 'all', 'in-stock', 'low-stock', 'out-of-stock', 'not-tracked'], true)) {
            $status = '';
        }
        $categoryId = request('category_id') ? (int) request('category_id') : null;

        $archived = request('archived', 'active');
        if (!in_array($archived, ['active', 'archived', 'all'], true)) {
            $archived = 'active';
        }

        $availability = request('availability', 'active');
        if (!in_array($availability, ['active', 'inactive', 'all'], true)) {
            $availability = 'active';
        }

        $perPage = (int) request('per_page', 25);
        if (!in_array($perPage, self::PAGE_SIZES, true)) {
            $perPage = 25;
        }

        $products = $this->inventoryService->search(
            query: $search,
            status: $status,
            categoryId: $categoryId,
            perPage: $perPage,
            archived: $archived,
            availability: $availability,
        );

        return Inertia::render('inventory/ProductList', [
            'products' => app(SensitiveData::class)->stripProducts($products->items()),
            'categories' => $this->productService->allCategories(),
            'meta' => [
                'current_page' => $products->currentPage(),
                'last_page' => $products->lastPage(),
                'per_page' => $products->perPage(),
                'total' => $products->total(),
            ],
            'filters' => [
                'search' => $search,
                'status' => $status,
                'category_id' => $categoryId,
                'archived' => $archived,
                'availability' => $availability,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function overview(): Response
    {
        $overview = $this->inventoryService->getOverview();

        return Inertia::render('inventory/Overview', [
            'overview' => $overview,
        ]);
    }

    public function movements(): Response
    {
        $productId = request('product_id') ? (int) request('product_id') : null;

        $movements = $this->inventoryService->getMovements(
            productId: $productId,
            perPage: 50,
        );

        return Inertia::render('inventory/Movements', [
            'movements' => $movements->items(),
            'meta' => [
                'current_page' => $movements->currentPage(),
                'last_page' => $movements->lastPage(),
                'per_page' => $movements->perPage(),
                'total' => $movements->total(),
            ],
        ]);
    }

    public function lowStock(): \Illuminate\Http\RedirectResponse
    {
        // The inventory list already filters by status; a second listing would
        // duplicate it and drift from its filters.
        return redirect()->route('inventory.index', ['status' => 'low-stock']);
    }

    public function adjust(): \Illuminate\Http\RedirectResponse
    {
        $data = request()->validate([
            // Archived products are hidden from every picker, so reject them here too
            // rather than trusting the client not to post one.
            'product_id' => [
                'required', 'integer',
                Rule::exists('products', 'id')->whereNull('archived_at'),
            ],
            'type' => 'required|string|in:adjustment,damage,consumption',
            'reason' => 'nullable|string|in:opening_correction,physical_count,damaged,lost,found,other',
            'quantity' => 'required|numeric',
            'notes' => 'nullable|string|max:500',
        ], [
            'product_id.exists' => 'That product is archived, so its stock cannot be adjusted.',
        ]);

        $reason = $data['reason'] ?? null;
        $notes = trim(implode(' — ', array_filter([
            $reason ? str_replace('_', ' ', $reason) : null,
            $data['notes'] ?? null,
        ])));

        $this->inventoryService->recordAdjustment(
            productId: (int) $data['product_id'],
            quantity: (float) $data['quantity'],
            type: $data['type'],
            notes: $notes !== '' ? $notes : null,
            user: auth()->user()?->username,
        );

        return back()->with('success', 'Stock adjusted successfully.');
    }

    public function valuation(): Response
    {
        $valuation = $this->inventoryService->getValuation();

        return Inertia::render('inventory/Valuation', [
            'valuation' => $valuation,
        ]);
    }
}
