<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Products\Services\ProductService;
use App\Domains\Products\Services\ProductTemplateService;
use App\Models\Product;
use App\Models\ProductTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Importing a catalog template clones a new company-owned product. It never
 * links to the template, so later edits on either side never propagate.
 */
class CompanyProductImportController extends Controller
{
    private const PAGE_SIZES = [10, 25, 50, 100];

    public function __construct(
        private readonly ProductTemplateService $templates,
        private readonly ProductService $products,
    ) {}

    public function catalog(): Response
    {
        $company = app(CompanyContext::class)->requireCompany();
        $search = trim((string) request('search', ''));
        $perPage = (int) request('per_page', 25);
        $perPage = in_array($perPage, self::PAGE_SIZES, true) ? $perPage : 25;

        $templates = ProductTemplate::query()
            ->where('organization_id', $company->organization_id)
            ->where('is_active', true)
            ->with('sellingUnits')
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%")
                        ->orWhere('barcode', 'like', "%{$search}%");
                });
            })
            ->orderBy('name')
            ->paginate($perPage);

        $imported = Product::query()
            ->where('company_id', $company->id)
            ->whereIn('template_id', $templates->pluck('id')->all())
            ->pluck('template_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        return Inertia::render('inventory/CatalogImport', [
            'products' => collect($templates->items())->map(fn (ProductTemplate $template) => [
                'id' => $template->id,
                'name' => $template->name,
                'sku' => $template->sku,
                'barcode' => $template->barcode,
                'category' => $template->category_name ? ['name' => $template->category_name] : null,
                'category_id' => null,
                'selling_units' => $template->sellingUnits->toArray(),
                'already_imported' => in_array($template->id, $imported, true),
            ])->values()->all(),
            'categories' => $this->products->allCategories(),
            'meta' => [
                'current_page' => $templates->currentPage(),
                'last_page' => $templates->lastPage(),
                'per_page' => $templates->perPage(),
                'total' => $templates->total(),
            ],
            'filters' => [
                'search' => $search,
                'page_size' => $perPage,
            ],
        ]);
    }

    /**
     * Clone one or more organization templates into the active company.
     */
    public function store(Request $request): JsonResponse|\Illuminate\Http\RedirectResponse
    {
        $company = app(CompanyContext::class)->requireCompany();

        $data = $request->validate([
            'product_ids' => ['required', 'array', 'min:1'],
            'product_ids.*' => ['integer'],
        ]);

        $templates = ProductTemplate::query()
            ->where('organization_id', $company->organization_id)
            ->whereIn('id', $data['product_ids'])
            ->get();

        $created = 0;
        $already = 0;

        foreach ($templates as $template) {
            $exists = Product::query()
                ->where('company_id', $company->id)
                ->where('template_id', $template->id)
                ->exists();

            $this->templates->cloneIntoCompany($template, $company->id);

            $exists ? $already++ : $created++;
        }

        $message = $created === 1
            ? '1 product imported into inventory.'
            : "{$created} products imported into inventory.";

        if ($already > 0) {
            $message .= " {$already} already in inventory.";
        }

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'added' => $created,
                'already' => $already,
            ]);
        }

        return back()->with('success', $message);
    }
}
