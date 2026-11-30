<?php

namespace App\Http\Controllers;

use App\Domains\Company\Services\CompanyScope;
use App\Domains\Products\Services\ProductQuantityService;
use App\Domains\Products\Services\ProductService;
use App\Domains\Products\Services\ProductUnitService;
use App\Domains\Warehouse\Services\ProductionService;
use App\Models\WarehouseProductionEntry;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProductionController extends Controller
{
    public function __construct(
        private readonly ProductionService $production,
        private readonly ProductService $products,
        private readonly ProductQuantityService $quantities,
    ) {}

    public function index(Request $request): Response
    {
        $query = WarehouseProductionEntry::with(['product', 'createdBy'])
            ->when($request->filled('search'), function ($query) use ($request) {
                $term = '%' . $request->string('search') . '%';
                $query->where(function ($query) use ($term) {
                    $query->where('entry_number', 'like', $term)
                        ->orWhereHas('product', fn ($product) => $product->where('name', 'like', $term));
                });
            })
            ->when($request->filled('status'), fn ($query) => $query->where('status', $request->string('status')))
            ->when($request->filled('product_id'), fn ($query) => $query->where('product_id', (int) $request->input('product_id')))
            ->when($request->filled('date_from'), fn ($query) => $query->whereDate('production_date', '>=', $request->input('date_from')))
            ->when($request->filled('date_to'), fn ($query) => $query->whereDate('production_date', '<=', $request->input('date_to')))
            ->orderByDesc('production_date')
            ->orderByDesc('id');

        $entries = $query->paginate(25);

        return Inertia::render('warehouse/Production/Index', [
            'entries' => array_map(fn (WarehouseProductionEntry $entry) => $this->entryPayload($entry, false), $entries->items()),
            'meta' => [
                'current_page' => $entries->currentPage(),
                'last_page' => $entries->lastPage(),
                'total' => $entries->total(),
                'per_page' => $entries->perPage(),
            ],
            'filters' => $request->only(['search', 'status', 'product_id', 'date_from', 'date_to']),
            'products' => $this->productOptions(),
        ]);
    }

    public function create(Request $request): Response
    {
        return Inertia::render('warehouse/Production/Create', [
            'products' => $this->productOptions(),
            'selected_product_id' => $request->integer('product_id') ?: null,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $companyId = app(CompanyScope::class)->requireId();

        $data = $request->validate([
            'product_id' => [
                'required', 'integer',
                Rule::exists('products', 'id')->where('company_id', $companyId)->whereNull('archived_at'),
            ],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'unit_key' => ['nullable', 'string', 'max:100'],
            'base_cost' => ['required', 'numeric', 'min:0'],
            'packaging_cost' => ['nullable', 'numeric', 'min:0'],
            'labour_cost' => ['nullable', 'numeric', 'min:0'],
            'other_cost' => ['nullable', 'numeric', 'min:0'],
            'production_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
        ]);

        $entry = $this->production->create(
            productId: (int) $data['product_id'],
            quantity: (float) $data['quantity'],
            baseCost: (float) $data['base_cost'],
            packagingCost: (float) ($data['packaging_cost'] ?? 0),
            labourCost: (float) ($data['labour_cost'] ?? 0),
            otherCost: (float) ($data['other_cost'] ?? 0),
            productionDate: $data['production_date'] ?? null,
            notes: $data['notes'] ?? null,
            actor: $request->user(),
            idempotencyKey: $data['idempotency_key'] ?? null,
            unitKey: $data['unit_key'] ?? null,
        );

        return redirect()->route('warehouse.production.show', $entry->id)
            ->with('success', 'Production entry posted.');
    }

    public function show(int $id): Response
    {
        $entry = WarehouseProductionEntry::with(['product', 'createdBy', 'reversedBy', 'inventoryTransaction'])
            ->findOrFail($id);

        return Inertia::render('warehouse/Production/Show', [
            'entry' => $this->entryPayload($entry),
        ]);
    }

    public function reverse(Request $request, int $id): RedirectResponse
    {
        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->production->reverse($id, $data['reason'] ?? null, $request->user());

        return back()->with('success', 'Production entry reversed.');
    }

    private function productOptions(): array
    {
        return array_map(fn ($product) => [
            'id' => $product->id,
            'name' => $product->name,
            'sku' => $product->sku,
            'stock_quantity' => (float) $product->stock_quantity,
            'base_unit_id' => $product->base_unit_id,
            'base_unit_name' => $product->base_unit_name,
            'track_inventory' => (bool) $product->track_inventory,
            'units' => $this->quantities->options($product),
        ], $this->products->search(perPage: 500, activeCompanyOnly: true)->items());
    }

    private function entryPayload(WarehouseProductionEntry $entry, bool $full = true): array
    {
        $payload = [
            'id' => $entry->id,
            'entry_number' => $entry->entry_number,
            'production_date' => $entry->production_date?->format('Y-m-d'),
            'product' => $entry->product?->only(['id', 'name', 'sku']),
            'quantity' => (float) $entry->quantity,
            'entered_quantity' => $entry->entered_quantity === null ? null : (float) $entry->entered_quantity,
            'entered_unit_key' => $entry->entered_unit_key,
            'entered_unit_id' => $entry->entered_unit_id,
            'entered_unit_name' => $entry->entered_unit_name,
            'conversion_factor' => $entry->conversion_factor === null ? null : (float) $entry->conversion_factor,
            'stock_unit_id' => $entry->stock_unit_id ?: $entry->product?->base_unit_id,
            'stock_unit_name' => app(ProductUnitService::class)->resolveDisplayUnit(
                $entry->stock_unit_id ?: $entry->product?->base_unit_id,
            ),
            'total_cost' => (float) $entry->total_cost,
            'unit_cost' => (float) $entry->unit_cost,
            'cost_per_entered_unit' => $entry->entered_quantity
                ? round((float) $entry->total_cost / (float) $entry->entered_quantity, 6)
                : (float) $entry->unit_cost,
            'status' => $entry->status,
            'created_by' => $entry->createdBy?->name,
            'created_at' => $entry->created_at?->toISOString(),
        ];

        if (! $full) {
            return $payload;
        }

        return $payload + [
            'base_cost' => (float) $entry->base_cost,
            'packaging_cost' => (float) $entry->packaging_cost,
            'labour_cost' => (float) $entry->labour_cost,
            'other_cost' => (float) $entry->other_cost,
            'previous_stock_quantity' => $entry->previous_stock_quantity,
            'previous_average_cost' => $entry->previous_average_cost,
            'inventory_transaction_id' => $entry->inventory_transaction_id,
            'inventory_reference' => $entry->inventoryTransaction?->reference,
            'posted_at' => $entry->posted_at?->toISOString(),
            'reversed_at' => $entry->reversed_at?->toISOString(),
            'reversed_by' => $entry->reversedBy?->name,
            'reverse_reason' => $entry->reverse_reason,
            'notes' => $entry->notes,
        ];
    }
}
