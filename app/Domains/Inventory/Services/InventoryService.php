<?php

namespace App\Domains\Inventory\Services;

use App\Domains\Company\CompanyContext;
use App\Domains\Contracts\InventoryOperations;
use App\Domains\Settings\Services\CompanySettingService;
use App\Models\CompanyProductStock;
use App\Models\InventoryTransaction;
use App\Models\Product;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class InventoryService implements InventoryOperations
{
    public function getOverview(): array
    {
        $totalProducts = Product::query()->count();

        $companyStock = CompanyProductStock::with(['product.sellingUnits'])->get();

        $inStock = $companyStock->where('status', 'in-stock')->count();
        $lowStock = $companyStock->where('status', 'low-stock')->count();
        $outOfStock = max(0, $totalProducts - $inStock - $lowStock);

        $totalValue = $companyStock->sum(fn (CompanyProductStock $stock) => max(
            0,
            (float) $stock->stock_quantity - (float) $stock->uncosted_qty,
        ) * (float) ($stock->product?->sellingUnits->min('sale_price') ?? 0));

        $recentMovements = InventoryTransaction::with(['product' => fn ($q) => $q->withArchived()])
            ->orderBy('created_at', 'desc')
            ->take(10)
            ->get()
            ->toArray();

        return [
            'total_products' => $totalProducts,
            'in_stock' => $inStock,
            'low_stock' => $lowStock,
            'out_of_stock' => $outOfStock,
            'total_value' => round($totalValue),
            'recent_movements' => $recentMovements,
        ];
    }

    public function search(
        string $query = '',
        ?string $status = null,
        ?int $categoryId = null,
        string $sortBy = 'name',
        string $sortDir = 'asc',
        int $perPage = 25,
        string $archived = 'active',
        string $availability = 'active'
    ): LengthAwarePaginator {
        // Archived products are hidden everywhere by Product's global scope; this
        // filter is the one browsing surface that can opt them back in.
        $q = match ($archived) {
            'archived' => Product::withArchived()->whereNotNull('products.archived_at'),
            'all' => Product::withArchived(),
            default => Product::query(),
        };

        $q->select('products.*')->with('category', 'sellingUnits');

        $companyStock = app(CompanyStockService::class);
        $companyStock->join($q);
        $hasCompanyStock = $companyStock->companyId() !== null;

        if ($query) {
            $q->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                  ->orWhere('sku', 'like', "%{$query}%")
                  ->orWhere('barcode', 'like', "%{$query}%");
            });
        }

        if ($status === 'not-tracked') {
            // Tracked-stock statuses mean nothing for a product whose stock is
            // not tracked at all, so this is its own dimension.
            $q->where('products.track_inventory', false);
        } elseif ($status && $status !== 'all') {
            $q->where('products.track_inventory', true);

            if ($hasCompanyStock) {
                $q->whereRaw("COALESCE(company_stock.status, 'out-of-stock') = ?", [$status]);
            } else {
                $q->where('status', $status);
            }
        }

        if ($categoryId) {
            $q->where('category_id', $categoryId);
        }

        $allowedSorts = ['name', 'sku', 'stock_quantity', 'status'];
        $sortBy = in_array($sortBy, $allowedSorts) ? $sortBy : 'name';
        $sortDir = $sortDir === 'desc' ? 'desc' : 'asc';

        $sortColumn = match ($sortBy) {
            'stock_quantity' => $hasCompanyStock ? 'company_stock.stock_quantity' : 'stock_quantity',
            'status' => $hasCompanyStock ? 'company_stock.status' : 'status',
            default => "products.{$sortBy}",
        };

        $products = $q->orderBy($sortColumn, $sortDir)->paginate($perPage);

        $companyStock->overlayMany($products->getCollection());

        // Attach computed stock value per product
        $products->getCollection()->transform(function ($product) {
            $product->stock_value = round($product->stock_quantity * ($product->sellingUnits->min('sale_price') ?? 0));
            return $product;
        });

        return $products;
    }

    /**
     * Record opening stock for a newly created product.
     */
    public function recordOpeningStock(
        int $productId,
        float $quantity,
        ?float $unitCost = null,
        ?string $user = null,
        ?string $documentDate = null,
    ): InventoryTransaction {
        return $this->applyMovement(
            productId: $productId,
            type: 'adjustment',
            quantity: $quantity,
            reference: 'INITIAL',
            notes: 'Opening stock (initial)',
            user: $user,
            referenceType: 'product',
            referenceId: $productId,
            unitCost: $unitCost,
            documentDate: $documentDate,
        );
    }

    /**
     * Recalculate status after a product threshold change.
     */
    public function recalculateStatus(Product $product): void
    {
        $product->status = app(CompanyStockService::class)->statusFor(
            (float) $product->stock_quantity,
            $product,
        );
        $product->save();
    }

    /**
     * Consume uncosted opening stock before a sale is costed.
     */
    public function consumeUncosted(Product $product, float $quantity): void
    {
        if ((float) $product->uncosted_qty <= 0) {
            return;
        }

        $product->uncosted_qty = max(0, (float) $product->uncosted_qty - $quantity);
        $product->save();
    }

    /**
     * Apply a purchase receipt's weighted-average cost and purchase metadata.
     *
     * Inventory owns stock-cost state; Purchasing supplies the receipt values.
     */
    public function applyPurchaseCost(
        Product $product,
        ?float $costPerBase,
        float $baseQuantity,
        float $unitCost,
    ): void {
        $product->last_purchase_cost = $unitCost;

        if ($product->default_purchase_cost === null) {
            $product->default_purchase_cost = $unitCost;
        }

        if ($costPerBase === null) {
            $product->save();
            return;
        }

        $qtyOnHand = (float) $product->stock_quantity;
        $uncosted = (float) ($product->uncosted_qty ?? 0);
        $oldAvg = $product->average_cost ?? $product->opening_cost;
        $inQty = $baseQuantity;

        if ($oldAvg === null) {
            // Existing stock has no reliable cost: keep it uncosted rather than
            // pretending it was bought at this price.
            if ($qtyOnHand > 0) {
                $product->uncosted_qty = $uncosted + $qtyOnHand;
            }
            $product->average_cost = $costPerBase;
        } else {
            $costedQty = max(0, $qtyOnHand - $uncosted);
            $product->average_cost = ($costedQty + $inQty) > 0
                ? (($costedQty * $oldAvg) + ($inQty * $costPerBase)) / ($costedQty + $inQty)
                : $costPerBase;
        }

        $product->save();
    }

    /**
     * Record a purchase inventory movement (increases stock).
     */
    public function recordPurchase(
        int $productId,
        float $quantity,
        ?string $packagingName = null,
        ?float $packagingQuantity = null,
        ?string $reference = null,
        ?string $notes = null,
        ?string $user = null,
        ?int $referenceId = null,
        ?float $unitCost = null,
        ?string $documentDate = null,
    ): InventoryTransaction {
        return $this->applyMovement(
            productId: $productId,
            type: 'purchase',
            quantity: $quantity,
            packagingName: $packagingName,
            packagingQuantity: $packagingQuantity,
            reference: $reference,
            notes: $notes,
            user: $user,
            referenceType: 'purchase',
            referenceId: $referenceId,
            unitCost: $unitCost,
            documentDate: $documentDate,
        );
    }

    /**
     * Record a sale inventory movement (decreases stock).
     */
    public function recordSale(
        int $productId,
        float $quantity,
        ?string $packagingName = null,
        ?float $packagingQuantity = null,
        ?string $reference = null,
        ?string $notes = null,
        ?string $user = null,
        ?int $referenceId = null,
        bool $bypassStockCheck = false,
        ?float $unitCost = null,
        ?string $documentDate = null,
    ): InventoryTransaction {
        return $this->applyMovement(
            productId: $productId,
            type: 'sale',
            quantity: -$quantity,
            packagingName: $packagingName,
            packagingQuantity: $packagingQuantity,
            reference: $reference,
            notes: $notes,
            user: $user,
            referenceType: 'sale',
            referenceId: $referenceId,
            bypassStockCheck: $bypassStockCheck,
            unitCost: $unitCost,
            documentDate: $documentDate,
        );
    }

    /**
     * Record a return inventory movement (reverses stock movement).
     */
    public function recordReturn(
        int $productId,
        float $quantity,
        string $returnType = 'sale',
        ?string $packagingName = null,
        ?float $packagingQuantity = null,
        ?string $reference = null,
        ?string $notes = null,
        ?string $user = null,
        ?int $referenceId = null,
        ?float $unitCost = null,
        ?string $documentDate = null,
    ): InventoryTransaction {
        $direction = $returnType === 'purchase' ? -$quantity : $quantity;
        return $this->applyMovement(
            productId: $productId,
            type: "{$returnType}-return",
            quantity: $direction,
            packagingName: $packagingName,
            packagingQuantity: $packagingQuantity,
            reference: $reference,
            notes: $notes,
            user: $user,
            referenceType: 'return',
            referenceId: $referenceId,
            unitCost: $unitCost,
            documentDate: $documentDate,
        );
    }

    /**
     * Record an adjustment inventory movement.
     */
    public function recordAdjustment(
        int $productId,
        float $quantity,
        string $type = 'adjustment',
        ?string $reference = null,
        ?string $notes = null,
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?string $packagingName = null,
        ?float $packagingQuantity = null,
        ?string $user = null,
        ?float $unitCost = null,
        ?string $documentDate = null,
    ): InventoryTransaction {
        return $this->applyMovement(
            productId: $productId,
            type: $type,
            quantity: $quantity,
            packagingName: $packagingName,
            packagingQuantity: $packagingQuantity,
            reference: $reference,
            notes: $notes,
            referenceType: $referenceType ?? 'manual',
            referenceId: $referenceId,
            user: $user,
            unitCost: $unitCost,
            documentDate: $documentDate,
        );
    }

    /**
     * Shared internal logic for all inventory movements.
     */
    private function applyMovement(
        int $productId,
        string $type,
        float $quantity,
        ?string $packagingName = null,
        ?float $packagingQuantity = null,
        ?string $reference = null,
        ?string $notes = null,
        ?string $user = null,
        ?string $referenceType = null,
        ?int $referenceId = null,
        bool $bypassStockCheck = false,
        ?float $unitCost = null,
        ?string $documentDate = null,
    ): InventoryTransaction {
        // Lock the product row for concurrency safety and hydrate the active
        // company's stock values before applying the movement.
        $product = Product::withArchived()->lockForUpdate()->findOrFail($productId);
        app(CompanyStockService::class)->hydrate($product);

        // Determine if this is a reversal transaction (reference prefixed with REV- should always be allowed)
        $isReversal = $reference !== null && str_starts_with($reference, 'REV-');
        // Determine if negative stock is allowed for this product
        $companyAllowsNegative = null;
        if ($company = app(CompanyContext::class)->company()) {
            $companyAllowsNegative = app(CompanySettingService::class)->get($company)['inventory']['allow_negative_stock'] ?? null;
        }
        // Only an explicit product value overrides the company setting; the
        // model's fallback default is not a user choice.
        $productAllowsNegative = $product->getRawOriginal('allow_negative_stock');
        $productAllowsNegative = $productAllowsNegative === null
            ? ($companyAllowsNegative ?? app(\App\Domains\Settings\Services\SettingService::class)->get()['inventory']['allow_negative_stock'] ?? true)
            : (bool) $productAllowsNegative;

        // Prevent negative stock for sales (unless allowed or bypassed by user confirmation)
        if ($quantity < 0 && $product->stock_quantity + $quantity < 0 && !$isReversal && !$productAllowsNegative && !($product->track_inventory === false) && !$bypassStockCheck) {
            throw new \InvalidArgumentException("Insufficient stock for product '{$product->name}' (available: {$product->stock_quantity}, requested: " . abs($quantity) . ")");
        }

        $oldStock = $product->stock_quantity;
        $product->stock_quantity += $quantity;
        $newStock = $product->stock_quantity;

        // Recalculate status
        if ($newStock <= 0) {
            $product->status = 'out-of-stock';
            // Only clamp to 0 if negative stock is NOT allowed
            if (!$productAllowsNegative && !$isReversal) {
                $product->stock_quantity = max(0, $newStock);
            }
        } elseif ($newStock <= $product->low_stock_threshold) {
            $product->status = 'low-stock';
        } else {
            $product->status = 'in-stock';
        }
        $product->save();

        return InventoryTransaction::create([
            'product_id' => $productId,
            'type' => $type,
            'quantity' => $quantity,
            'unit_cost' => $unitCost,
            'unit' => $product->base_unit_id,
            'packaging_name' => $packagingName,
            'packaging_quantity' => $packagingQuantity,
            'date' => now()->format('Y-m-d'),
            'document_date' => $documentDate,
            'reference' => $reference ?? 'ADJ-' . now()->format('ymd') . '-' . random_int(1000, 9999),
            'notes' => $notes,
            'user' => $user,
            'running_balance' => $product->stock_quantity,
            'reference_type' => $referenceType ?? 'manual',
            'reference_id' => $referenceId,
        ]);
    }

    /**
     * Legacy method — kept for backward compatibility. Prefer intent-specific methods.
     */
    public function recordTransaction(
        int $productId,
        string $type,
        float $quantity,
        ?string $notes = null,
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?string $packagingName = null,
        ?float $packagingQuantity = null,
    ): InventoryTransaction {
        return $this->recordAdjustment(
            productId: $productId,
            type: $type,
            quantity: $quantity,
            notes: $notes,
            referenceType: $referenceType,
            referenceId: $referenceId,
            packagingName: $packagingName,
            packagingQuantity: $packagingQuantity,
        );
    }

    public function getMovements(?int $productId = null, string $sortDir = 'desc', int $perPage = 25): LengthAwarePaginator
    {
        // History still renders for archived products — it records what happened.
        $q = InventoryTransaction::with(['product' => fn ($q) => $q->withArchived()]);

        if ($productId) {
            $q->where('product_id', $productId);
        }

        $sortDir = $sortDir === 'asc' ? 'asc' : 'desc';
        return $q->orderBy('created_at', $sortDir)->paginate($perPage);
    }

    public function getLowStock(): array
    {
        $companyStock = app(CompanyStockService::class);
        $query = Product::query()->select('products.*');
        $companyStock->join($query);

        if ($companyStock->companyId() !== null) {
            $query->whereRaw("COALESCE(company_stock.status, 'out-of-stock') IN ('low-stock', 'out-of-stock')")
                ->orderBy('company_stock.stock_quantity');
        } else {
            $query->where(function ($q) {
                $q->where('status', 'low-stock')
                  ->orWhere('status', 'out-of-stock');
            })->orderBy('stock_quantity');
        }

        $products = $query->take(20)->get();
        $companyStock->overlayMany($products);

        return $products->toArray();
    }

    public function getValuation(): array
    {
        $products = Product::with('sellingUnits');
        $products = $products->get();
        app(CompanyStockService::class)->overlayMany($products);
        $total = 0;
        $byCategory = [];

        foreach ($products as $product) {
            $unitCost = $product->sellingUnits->min('sale_price') ?? 0;
            $value = round($product->stock_quantity * $unitCost);
            $total += $value;

            $catName = $product->category?->name ?? 'Uncategorized';
            if (!isset($byCategory[$catName])) {
                $byCategory[$catName] = ['category' => $catName, 'products' => 0, 'value' => 0];
            }
            $byCategory[$catName]['products']++;
            $byCategory[$catName]['value'] += $value;
        }

        return [
            'total_value' => round($total),
            'by_category' => array_values($byCategory),
        ];
    }
}
