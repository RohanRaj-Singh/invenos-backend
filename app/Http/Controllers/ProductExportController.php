<?php

namespace App\Http\Controllers;

use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Products\Services\ProductSpreadsheetService;
use App\Domains\Reports\Services\ExportService;
use App\Models\Product;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProductExportController extends Controller
{
    private const HEADERS = [
        'SKU', 'Name', 'Category', 'Base Unit', 'Stock', 'Stock Status',
        'Purchase Cost', 'Selling Price', 'Barcode', 'Track Inventory',
    ];

    public function __construct(
        private readonly InventoryService $inventory,
        private readonly ExportService $export,
    ) {}

    /**
     * Export this company's adopted products, honouring the on-screen filters.
     */
    public function csv(Request $request): StreamedResponse
    {
        $products = $this->products($request);

        return $this->export->csv($products, self::HEADERS, 'products-' . now()->format('Ymd-His'));
    }

    /**
     * The canonical column template, so an operator can start from a known shape.
     */
    public function template(): StreamedResponse
    {
        return $this->export->csv([], array_values(ProductSpreadsheetService::FIELDS), 'product-import-template');
    }

    private function products(Request $request): array
    {
        $ids = collect($request->input('ids', []))
            ->map(fn ($id) => (int) $id)
            ->filter(fn (int $id) => $id > 0)
            ->unique()
            ->values();

        // A selected subset still goes through the company-scoped search so a
        // crafted id from another company resolves to nothing.
        $paginated = $this->inventory->search(
            query: (string) $request->input('search', ''),
            status: $request->filled('status') ? (string) $request->input('status') : null,
            categoryId: $request->filled('category_id') ? (int) $request->input('category_id') : null,
            perPage: 1000,
            archived: (string) $request->input('archived', 'active'),
            availability: (string) $request->input('availability', 'active'),
        );

        $rows = collect($paginated->items());

        if ($ids->isNotEmpty()) {
            $rows = $rows->filter(fn (Product $product) => $ids->contains((int) $product->id));
        }

        return $rows->map(fn (Product $product) => [
            $product->sku,
            $product->name,
            $product->category?->name ?? '',
            $product->base_unit_id,
            (float) $product->stock_quantity,
            $product->status,
            $product->last_purchase_cost !== null
                ? (float) $product->last_purchase_cost
                : ($product->default_purchase_cost !== null ? (float) $product->default_purchase_cost : ''),
            (float) ($product->sellingUnits->min('sale_price') ?? 0),
            $product->barcode ?? '',
            $product->track_inventory ? 'yes' : 'no',
        ])->values()->all();
    }
}
