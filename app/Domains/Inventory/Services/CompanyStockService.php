<?php

namespace App\Domains\Inventory\Services;

use App\Domains\Company\Services\CompanyScope;
use App\Models\CompanyProductStock;
use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class CompanyStockService
{
    public function companyId(): ?int
    {
        return app(CompanyScope::class)->id();
    }

    public function join(Builder $query, string $alias = 'company_stock'): Builder
    {
        $companyId = $this->companyId();

        if ($companyId === null) {
            return $query;
        }

        return $query->leftJoin("company_product_stock as {$alias}", function ($join) use ($alias, $companyId) {
            $join->on("{$alias}.product_id", '=', 'products.id')
                ->where("{$alias}.company_id", $companyId);
        });
    }

    public function find(int $productId): ?CompanyProductStock
    {
        $companyId = $this->companyId();

        if ($companyId === null) {
            return null;
        }

        return CompanyProductStock::forCompany($companyId)
            ->where('product_id', $productId)
            ->first();
    }

    public function getOrCreate(int $productId, bool $lock = false): CompanyProductStock
    {
        $companyId = app(CompanyScope::class)->requireId();
        $query = CompanyProductStock::forCompany($companyId)->where('product_id', $productId);

        if ($lock) {
            $query->lockForUpdate();
        }

        $stock = $query->first();

        if ($stock !== null) {
            return $stock;
        }

        return CompanyProductStock::create([
            'company_id' => $companyId,
            'product_id' => $productId,
            'stock_quantity' => 0,
            'uncosted_qty' => 0,
            'status' => 'out-of-stock',
        ]);
    }

    /**
     * Load the active company's stock values onto a product before a write.
     * The product's saved hook mirrors the values back into company stock.
     */
    public function hydrate(Product $product): CompanyProductStock
    {
        $stock = $this->getOrCreate((int) $product->id);

        $product->setAttribute('stock_quantity', (float) $stock->stock_quantity);
        $product->setAttribute('uncosted_qty', (float) $stock->uncosted_qty);
        $product->setAttribute('average_cost', $stock->average_cost);
        $product->setAttribute('last_purchase_cost', $stock->last_purchase_cost);
        $product->setAttribute('status', $stock->status);
        $product->companyStockHydrated = true;

        return $stock;
    }

    /**
     * Overlay company stock onto a read-only product model. Does not create rows.
     */
    public function overlay(Product $product): Product
    {
        $stock = $this->find((int) $product->id);

        $product->setAttribute('stock_quantity', $stock ? (float) $stock->stock_quantity : 0.0);
        $product->setAttribute('uncosted_qty', $stock ? (float) $stock->uncosted_qty : 0.0);
        $product->setAttribute('average_cost', $stock?->average_cost);
        $product->setAttribute('last_purchase_cost', $stock?->last_purchase_cost);
        $product->setAttribute('status', $stock?->status ?? 'out-of-stock');

        return $product;
    }

    public function overlayMany(iterable $products): void
    {
        $companyId = $this->companyId();

        if ($companyId === null) {
            return;
        }

        $items = $products instanceof Collection ? $products : collect($products);
        $ids = $items->pluck('id')->filter()->all();

        if (empty($ids)) {
            return;
        }

        $stocks = CompanyProductStock::forCompany($companyId)
            ->whereIn('product_id', $ids)
            ->get()
            ->keyBy('product_id');

        foreach ($items as $product) {
            $stock = $stocks->get($product->id);

            $product->setAttribute('stock_quantity', $stock ? (float) $stock->stock_quantity : 0.0);
            $product->setAttribute('uncosted_qty', $stock ? (float) $stock->uncosted_qty : 0.0);
            $product->setAttribute('average_cost', $stock?->average_cost);
            $product->setAttribute('last_purchase_cost', $stock?->last_purchase_cost);
            $product->setAttribute('status', $stock?->status ?? 'out-of-stock');
        }
    }

    /**
     * Mirror product-level compatibility fields into the active company's stock row.
     * Product write paths hydrate first, so this is safe for the active company.
     */
    public function syncFromProduct(Product $product): void
    {
        $companyId = $this->companyId();

        if ($companyId === null) {
            return;
        }

        $stock = CompanyProductStock::forCompany($companyId)
            ->where('product_id', $product->id)
            ->first()
            ?? new CompanyProductStock([
                'company_id' => $companyId,
                'product_id' => $product->id,
            ]);

        $stock->company_id = $companyId;
        $stock->product_id = $product->id;
        $stock->stock_quantity = (float) $product->stock_quantity;
        $stock->uncosted_qty = (float) ($product->uncosted_qty ?? 0);
        $stock->average_cost = $product->average_cost;
        $stock->last_purchase_cost = $product->last_purchase_cost;
        $stock->status = $product->status;
        $stock->save();
    }

    public function statusFor(float $stock, Product $product): string
    {
        if ($stock <= 0) {
            return 'out-of-stock';
        }

        if ($stock <= (float) $product->low_stock_threshold) {
            return 'low-stock';
        }

        return 'in-stock';
    }
}
