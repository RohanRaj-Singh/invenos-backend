<?php

namespace App\Domains\Products\Services;

use App\Domains\Company\Services\CompanyGuard;
use App\Domains\Inventory\Services\CompanyStockService;
use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Products\DTOs\CreateProductData;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductPackaging;
use App\Models\SellingUnit;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class ProductService
{
    public function __construct(
        private readonly PackagingDerivationEngine $derivationEngine,
        private readonly ProductUnitService $productUnitService,
    ) {}

    public function search(string $query = '', ?int $categoryId = null, int $perPage = 25, bool $activeCompanyOnly = false): LengthAwarePaginator
    {
        $q = Product::query()->select('products.*');
        $companyStock = app(CompanyStockService::class);
        $companyStock->join($q);

        if ($query) {
            $q->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                  ->orWhere('sku', 'like', "%{$query}%")
                  ->orWhere('barcode', 'like', "%{$query}%");
            });
        }

        if ($categoryId) {
            $q->where('category_id', $categoryId);
        }

        $products = $q->with('category', 'sellingUnits')
            ->orderBy('name')
            ->paginate($perPage);

        $companyStock->overlayMany($products->getCollection());

        return $products;
    }

    /**
     * Bounded POS search: exact barcode/SKU first, then indexed prefixes, then
     * a short contains fallback. Returns only what the cart needs.
     *
     * @return \Illuminate\Support\Collection<int, Product>
     */
    public function searchForPos(string $query, int $limit = 8): \Illuminate\Support\Collection
    {
        $query = trim($query);
        $limit = max(1, min($limit, 20));

        if ($query === '') {
            return collect();
        }

        $like = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $query);

        $base = function () {
            $q = Product::query()
                ->select([
                    'products.id', 'products.name', 'products.sku', 'products.barcode',
                    'products.base_unit_id', 'products.track_inventory',
                    'products.low_stock_threshold', 'products.category_id',
                ])
                ->with([
                    'sellingUnits' => fn ($relation) => $relation
                        ->select('id', 'product_id', 'name', 'unit_id', 'quantity', 'sale_price', 'is_default'),
                    'category:id,name',
                ]);

            app(CompanyStockService::class)->join($q);

            return $q->addSelect(['company_stock.stock_quantity', 'company_stock.status']);
        };

        // A scanner sends a complete barcode. Keep that lookup on the barcode
        // index instead of an OR that the optimizer can turn into a scan, and
        // stop there: a scan wants that product, not eight fuzzy neighbours.
        $barcode = $base()
            ->where('products.barcode', $query)
            ->orderBy('products.name')
            ->limit($limit)
            ->get();

        if ($barcode->isNotEmpty()) {
            return $barcode;
        }

        $sku = $base()
            ->where('products.sku', $query)
            ->orderBy('products.name')
            ->limit($limit)
            ->get();

        if ($sku->isNotEmpty()) {
            return $sku;
        }

        $results = collect();

        $namePrefix = $base()
            ->where('products.name', 'like', $like.'%')
            ->whereNotIn('products.id', $results->pluck('id'))
            ->orderBy('products.name')
            ->limit($limit - $results->count())
            ->get();

        $results = $results->concat($namePrefix);

        if ($results->count() >= $limit) {
            return $results;
        }

        $codePrefix = $base()
            ->where(function ($q) use ($like) {
                $q->where('products.sku', 'like', $like.'%')
                    ->orWhere('products.barcode', 'like', $like.'%');
            })
            ->whereNotIn('products.id', $results->pluck('id'))
            ->orderBy('products.name')
            ->limit($limit - $results->count())
            ->get();

        $results = $results->concat($codePrefix);

        if ($results->count() >= $limit) {
            return $results;
        }

        // Contains keeps the old search behaviour for names that neither start
        // with nor equal the query. It is the only unindexed pass and is always
        // last, so exact and prefix matches never pay for it.
        $contains = $base()
            ->where('products.name', 'like', '%'.$like.'%')
            ->whereNotIn('products.id', $results->pluck('id'))
            ->orderBy('products.name')
            ->limit($limit - $results->count())
            ->get();

        return $results->concat($contains);
    }

    public function create(CreateProductData $data): Product
    {
        return DB::transaction(function () use ($data) {
            if ($data->categoryId !== null) {
                app(CompanyGuard::class)->category($data->categoryId);
            }

            // 1. Create the product record with no stock. Inventory owns the
            // opening movement and the resulting balance/status.
            $attributes = $data->toArray();
            $attributes['stock_quantity'] = 0;
            $attributes['status'] = 'out-of-stock';
            $product = Product::create($attributes);

            if ($data->stockQuantity > 0) {
                app(InventoryService::class)->recordOpeningStock(
                    productId: $product->id,
                    quantity: $data->stockQuantity,
                    unitCost: $data->defaultPurchaseCost,
                    user: $data->createdBy,
                );
                $product = $product->fresh();
            }

            // 4. Handle packaging levels (if provided)
            if (!empty($data->packaging)) {
                $this->savePackaging($product->id, $data->packaging);

                // Derive selling units from packaging structure
                $this->derivationEngine->derive($product->id);
                $this->syncPackagingSellingUnits($product->id, $data->sellingUnits);
            } elseif (!empty($data->sellingUnits)) {
                foreach ($data->sellingUnits as $unit) {
                    $product->sellingUnits()->create([
                        'name' => $unit['name'],
                        'unit_id' => $unit['unit_id'] ?? $data->baseUnitId,
                        'quantity' => $unit['quantity'] ?? 1,
                        'sale_price' => $unit['sale_price'] ?? 0,
                        'is_default' => $unit['is_default'] ?? false,
                    ]);
                }
            }

            // 6. Ensure at least one default selling unit exists
            if ($product->sellingUnits()->count() === 0) {
                $unitName = $this->productUnitService->resolveDisplayUnit($data->baseUnitId);
                $product->sellingUnits()->create([
                    'name' => $unitName,
                    'unit_id' => $data->baseUnitId,
                    'quantity' => 1,
                    'sale_price' => 0,
                    'is_default' => true,
                ]);
            }

            // 7. Ensure exactly one default selling unit
            $this->ensureSingleDefault($product->id);

            return $product->load('category', 'sellingUnits', 'packaging');
        });
    }

    public function update(int $id, array $data, bool $recalculateStatus = true): Product
    {
        return DB::transaction(function () use ($id, $data, $recalculateStatus) {
            $product = Product::withArchived()->findOrFail($id);

            if (app(\App\Domains\Company\Services\CompanyScope::class)->id() !== null) {
                app(CompanyStockService::class)->hydrate($product);
            }

            if (array_key_exists('category_id', $data) && $data['category_id'] !== null) {
                app(CompanyGuard::class)->category((int) $data['category_id']);
            }

            $previousBaseUnit = $product->base_unit_id;

            $product->update($data);

            // A base-unit change leaves custom selling units pointing at the old
            // unit, which then shows up as a bogus entry option. Reset them to
            // the new stock unit so the product has one consistent unit system.
            if (array_key_exists('base_unit_id', $data)
                && ($data['base_unit_id'] ?: 'piece') !== ($previousBaseUnit ?: 'piece')
                && ! array_key_exists('selling_units', $data)
                && ! array_key_exists('packaging', $data)) {
                $this->realignSellingUnitsToBaseUnit($product);
            }

            // If packaging levels were provided, update them and re-derive
            if (array_key_exists('packaging', $data)) {
                // Delete existing packaging levels and replace
                $product->packaging()->delete();

                if (!empty($data['packaging'])) {
                    $this->savePackaging($product->id, $data['packaging']);
                    $this->derivationEngine->derive($product->id);
                } else {
                    // Packaging was cleared — clean up derived selling units.
                    // This nulls packaging_id on customized units and deletes
                    // non-customized ones (handled by the derivation engine's
                    // cleanup with an empty active unit set).
                    $this->derivationEngine->derive($product->id);
                }
            }

            // Sync explicit selling units (legacy/custom path — mirrors create).
            // When packaging levels were just re-derived above, the derivation
            // engine owns the units, so skip reconciliation to avoid
            // duplicating/overwriting derived units. Custom (non-packaged)
            // products fall through and keep their explicit units in sync.
            $packagingProvided = array_key_exists('packaging', $data) && !empty($data['packaging']);
            if ($packagingProvided) {
                $this->syncPackagingSellingUnits($product->id, $data['selling_units'] ?? []);
            } elseif (array_key_exists('selling_units', $data)) {
                $this->syncSellingUnits($product->id, $data['selling_units']);
            }

            // Inventory owns stock status. A threshold edit may change the
            // status classification, so ask inventory to recalculate it.
            if ($recalculateStatus) {
                app(InventoryService::class)->recalculateStatus($product);
            }

            return $product->load('category', 'sellingUnits', 'packaging');
        });
    }

    public function delete(int $id): ?bool
    {
        return DB::transaction(function () use ($id) {
            $product = Product::findOrFail($id);

            // Delete packaging levels (cascades to nullify packaging_id on selling units)
            $product->packaging()->delete();

            return $product->delete();
        });
    }

    public function restore(int $id): Product
    {
        $product = Product::withTrashed()->withArchived()->findOrFail($id);

        if (app(\App\Domains\Company\Services\CompanyScope::class)->id() !== null) {
            app(CompanyStockService::class)->hydrate($product);
        }

        $product->restore();
        return $product;
    }

    public function get(int $id): Product
    {
        $product = Product::withArchived()
            ->with('category', 'sellingUnits', 'packaging.containerUnit', 'packaging.containsUnit')
            ->findOrFail($id);

        return app(CompanyStockService::class)->overlay($product);
    }

    public function generateSku(string $name): string
    {
        $prefix = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $name), 0, 3));
        // Archived SKUs are still taken — they must not be handed out again.
        $count = Product::withTrashed()->withArchived()->where('sku', 'like', "{$prefix}-%")->count() + 1;
        $sku = "{$prefix}-" . str_pad((string) $count, 4, '0', STR_PAD_LEFT);

        if (Product::withTrashed()->withArchived()->where('sku', $sku)->exists()) {
            $sku = "{$prefix}-" . str_pad((string) ($count + 1), 4, '0', STR_PAD_LEFT);
        }

        return $sku;
    }

    public function allCategories(): array
    {
        return Category::orderBy('name')->get()->toArray();
    }

    /**
     * Save packaging levels for a product (replaces any existing levels).
     */
    private function savePackaging(int $productId, array $levels): void
    {
        $rows = [];
        foreach ($levels as $level) {
            $rows[] = [
                'product_id'        => $productId,
                'container_unit_id' => $level['container_unit_id'],
                'contains_unit_id'  => $level['contains_unit_id'],
                'quantity'          => $level['quantity'],
                'level'             => $level['level'],
                'created_at'        => now(),
                'updated_at'        => now(),
            ];
        }

        ProductPackaging::insert($rows);
    }

    /**
     * Apply submitted business values to units derived from packaging.
     * The derivation engine owns name/quantity/packaging membership; this
     * method only updates the user-owned price/barcode/SKU fields.
     */
    private function syncPackagingSellingUnits(int $productId, array $provided): void
    {
        if ($provided === []) {
            return;
        }

        $derived = SellingUnit::where('product_id', $productId)
            ->whereNotNull('product_unit_id')
            ->get();

        foreach ($provided as $unit) {
            $productUnitId = $unit['product_unit_id'] ?? null;
            $target = $productUnitId
                ? $derived->first(fn (SellingUnit $candidate) => (int) $candidate->product_unit_id === (int) $productUnitId)
                : null;

            if ($target === null) {
                $target = $derived->first(fn (SellingUnit $candidate) => $candidate->name === ($unit['name'] ?? ''));
            }

            if ($target === null) {
                continue;
            }

            $target->sale_price = (float) ($unit['sale_price'] ?? $target->sale_price);
            $target->barcode = $unit['barcode'] ?? $target->barcode;
            $target->sku = $unit['sku'] ?? $target->sku;
            $target->save();
        }
    }

    /**
     * Point custom selling units at the product's new stock unit.
     *
     * Their quantity factors are reset to 1 because the old factors described
     * the previous unit system, not the new one.
     */
    private function realignSellingUnitsToBaseUnit(Product $product): void
    {
        $baseUnitId = $product->base_unit_id ?: 'piece';
        $unitName = app(ProductUnitService::class)->resolveDisplayUnit($baseUnitId);

        $units = SellingUnit::where('product_id', $product->id)->get();

        foreach ($units as $unit) {
            $unit->update([
                'unit_id' => $baseUnitId,
                'quantity' => 1,
                'name' => $unit->packaging_id === null ? $unitName : $unit->name,
            ]);
        }
    }

    /**
     * Ensure exactly one selling unit is marked as default.
     */
    private function ensureSingleDefault(int $productId): void
    {
        $units = SellingUnit::where('product_id', $productId)->orderBy('id')->get();
        $defaults = $units->where('is_default', true);

        // A product with units but no default cannot be priced by the cart or
        // the POS: promote the first unit rather than leaving it unusable.
        if ($defaults->isEmpty()) {
            $units->first()?->update(['is_default' => true]);
            return;
        }

        if ($defaults->count() > 1) {
            // Keep only the first default, clear others
            $first = $defaults->shift();
            SellingUnit::whereIn('id', $defaults->pluck('id'))
                ->update(['is_default' => false]);
        }
    }

    /**
     * Reconcile the product's custom (non-derived) selling units against the
     * submitted payload.
     *
     * Units generated by the packaging derivation engine (packaging_id NOT
     * NULL) are ignored here — the engine owns them. Custom units are matched
     * positionally so an edit updates in place (preserving ids), creates new
     * units when the list grows, and removes custom units the user deleted.
     */
    private function syncSellingUnits(int $productId, array $provided): void
    {
        $existing = SellingUnit::where('product_id', $productId)
            ->whereNull('packaging_id')
            ->orderBy('id')
            ->get();

        $existingCount = $existing->count();
        $seen = [];

        foreach ($provided as $i => $unit) {
            $payload = [
                'name'            => $unit['name'] ?? ('Unit ' . ($i + 1)),
                'unit_id'         => $unit['unit_id'] ?? ($unit['name'] ?? 'Unit'),
                'quantity'        => isset($unit['quantity']) ? (float) $unit['quantity'] : 1.0,
                'sale_price'      => isset($unit['sale_price']) ? (float) $unit['sale_price'] : 0.0,
                'is_default'      => isset($unit['is_default']) && $unit['is_default'],
                'product_unit_id' => $unit['product_unit_id'] ?? null,
            ];

            // Default the first unit if none is explicitly marked.
            if ($i === 0 && !array_key_exists('is_default', $unit)) {
                $payload['is_default'] = true;
            }

            // Update in place when the position maps to a matching custom unit;
            // otherwise create a fresh unit.
            if ($i < $existingCount) {
                $target = $existing->get($i);
                if ($target !== null && $target->product_unit_id === $payload['product_unit_id']) {
                    $target->update($payload);
                    $seen[] = $target->id;
                    continue;
                }
            }

            $created = SellingUnit::create(array_merge(['product_id' => $productId], $payload));
            $seen[] = $created->id;
        }

        // Remove custom units that are no longer part of the submission.
        if (!empty($seen)) {
            SellingUnit::where('product_id', $productId)
                ->whereNull('packaging_id')
                ->whereNotIn('id', $seen)
                ->delete();
        }

        $this->ensureSingleDefault($productId);
    }

}
