<?php

namespace App\Http\Controllers;

use App\Domains\Organization\OrganizationContext;
use App\Domains\Products\Services\ProductTemplateService;
use App\Models\ProductTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Organization catalog of reusable templates.
 *
 * A template is a snapshot: editing it never changes a company product that was
 * cloned from it, and deleting it leaves those products untouched.
 */
class OrganizationCatalogController extends Controller
{
    private const BASE_PATH = '/workspace/catalog/products';

    public function __construct(
        private readonly ProductTemplateService $templates,
        private readonly OrganizationContext $organization,
    ) {}

    public function index(): Response
    {
        $search = (string) request('search', '');
        $categoryId = request('category_id') ? (int) request('category_id') : null;
        $archived = (string) request('archived', 'active');
        $archived = in_array($archived, ['active', 'archived', 'all'], true) ? $archived : 'active';
        $perPage = (int) request('per_page', 25);
        $perPage = in_array($perPage, [10, 25, 50, 100, 250], true) ? $perPage : 25;

        $organization = $this->organization->requireOrganization();

        $query = ProductTemplate::query()
            ->where('organization_id', $organization->id)
            ->with('sellingUnits');

        if ($archived === 'active') {
            $query->whereNull('retired_at');
        } elseif ($archived === 'archived') {
            $query->whereNotNull('retired_at');
        }

        if ($categoryId !== null) {
            $categoryName = \App\Models\Category::where('organization_id', $organization->id)
                ->whereKey($categoryId)
                ->value('name');

            $query->where('category_name', $categoryName);
        }

        if ($search !== '') {
            $query->where(function ($query) use ($search) {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('barcode', 'like', "%{$search}%");
            });
        }

        $templates = $query->orderBy('name')->paginate($perPage);

        return Inertia::render('Workspace/Catalog/Index', [
            'organization' => $organization->only(['id', 'name', 'code']),
            'products' => collect($templates->items())->map(fn (ProductTemplate $t) => $this->catalogPayload($t))->values()->all(),
            'categories' => $this->categories(),
            'meta' => [
                'current_page' => $templates->currentPage(),
                'last_page' => $templates->lastPage(),
                'per_page' => $templates->perPage(),
                'total' => $templates->total(),
            ],
            'filters' => ['search' => $search, 'category_id' => $categoryId, 'archived' => $archived, 'per_page' => $perPage],
            'catalogMode' => true,
            'basePath' => self::BASE_PATH,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Workspace/Catalog/Create', [
            'categories' => $this->categories(),
            'generated_sku' => '',
            'catalogMode' => true,
            'basePath' => self::BASE_PATH,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $template = $this->templates->createFromPayload(
            $this->templateData($request),
            $request->user()?->id,
        );

        return redirect()
            ->route('workspace.catalog.products.show', $template->id)
            ->with('success', 'Catalog template created.');
    }

    public function show(int $product): Response
    {
        $template = $this->findTemplate($product);

        return Inertia::render('Workspace/Catalog/Show', [
            'product' => $this->catalogPayload($template, includePackaging: true),
            'lifecycle' => [
                'can_delete' => true,
                'delete_blocker' => null,
                'can_archive' => $template->retired_at === null,
                'can_unarchive' => $template->retired_at !== null,
            ],
            'catalogMode' => true,
            'basePath' => self::BASE_PATH,
        ]);
    }

    public function edit(int $product): Response
    {
        $template = $this->findTemplate($product);

        return Inertia::render('Workspace/Catalog/Edit', [
            'product' => $this->catalogPayload($template, includePackaging: true),
            'categories' => $this->categories(),
            'catalogMode' => true,
            'basePath' => self::BASE_PATH,
        ]);
    }

    public function update(Request $request, int $product): RedirectResponse
    {
        $template = $this->findTemplate($product);
        $this->templates->updateFromPayload($template, $this->templateData($request));

        return redirect()
            ->route('workspace.catalog.products.show', $template->id)
            ->with('success', 'Catalog template updated. Existing imported products are unchanged.');
    }

    public function archive(int $product): RedirectResponse
    {
        $template = $this->findTemplate($product);
        $template->forceFill(['retired_at' => now()])->save();

        return back()->with('success', 'Template retired. Imported products are unaffected.');
    }

    public function unarchive(int $product): RedirectResponse
    {
        $template = $this->findTemplate($product);
        $template->forceFill(['retired_at' => null])->save();

        return back()->with('success', 'Template restored.');
    }

    public function destroy(int $product): RedirectResponse
    {
        $template = $this->findTemplate($product);
        $template->delete();

        return redirect()
            ->route('workspace.catalog.products.index')
            ->with('success', 'Template deleted. Imported products are unaffected.');
    }

    public function generateSku(): JsonResponse
    {
        return response()->json(['sku' => '']);
    }

    private function findTemplate(int $id): ProductTemplate
    {
        return ProductTemplate::query()
            ->where('organization_id', $this->organization->requireOrganization()->id)
            ->with(['sellingUnits', 'packaging'])
            ->findOrFail($id);
    }

    /**
     * @return array<string, mixed>
     */
    private function templateData(Request $request): array
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'sku' => 'nullable|string|max:100',
            'barcode' => 'nullable|string|max:100',
            'category_id' => 'nullable|integer',
            'description' => 'nullable|string|max:2000',
            'base_unit_id' => 'required|string|max:50',
            'track_inventory' => 'boolean',
            'selling_units' => 'nullable|array',
            'selling_units.*.name' => 'required_with:selling_units|string|max:100',
            'selling_units.*.sale_price' => 'required_with:selling_units|numeric|min:0',
            'selling_units.*.quantity' => 'nullable|numeric|min:0.01',
            'packaging' => 'nullable|array',
            'packaging.*.container_unit_id' => 'required_with:packaging|integer|exists:product_units,id',
            'packaging.*.contains_unit_id' => 'required_with:packaging|integer|exists:product_units,id',
            'packaging.*.quantity' => 'required_with:packaging|numeric|min:0.01',
            'packaging.*.level' => 'required_with:packaging|integer|min:1',
        ]);

        $data['organization_id'] = $this->organization->requireOrganization()->id;
        $data['category_name'] = $this->templates->categoryName(
            $data['category_id'] ?? null,
            $data['organization_id'],
        );

        // A category id from another organization must not be assignable.
        if (! empty($data['category_id']) && $data['category_name'] === null) {
            abort(404);
        }

        return $data;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function categories(): array
    {
        return \App\Models\Category::where('organization_id', $this->organization->requireOrganization()->id)
            ->orderBy('name')
            ->get()
            ->toArray();
    }

    /**
     * Product-compatible payload so the existing catalog pages render unchanged.
     *
     * @return array<string, mixed>
     */
    private function catalogPayload(ProductTemplate $template, bool $includePackaging = false): array
    {
        $template->loadMissing('sellingUnits', 'packaging');

        return [
            'id' => $template->id,
            'name' => $template->name,
            'sku' => $template->sku,
            'barcode' => $template->barcode,
            'category_id' => null,
            'category' => $template->category_name ? ['id' => null, 'name' => $template->category_name] : null,
            'description' => $template->description,
            'product_type' => 'simple',
            'base_unit_id' => $template->base_unit_id,
            'track_inventory' => $template->track_inventory,
            'low_stock_threshold' => 0,
            'stock_quantity' => 0,
            'status' => 'out-of-stock',
            'selling_units' => $template->sellingUnits->toArray(),
            'packaging' => $includePackaging ? $template->packaging->toArray() : [],
            'archived_at' => $template->retired_at?->toIso8601String(),
            'archive_reason' => null,
            'created_at' => $template->created_at?->toIso8601String(),
        ];
    }
}
