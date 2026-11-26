<?php

namespace App\Domains\Products\Services;

use App\Models\CompanyProductStock;
use App\Models\Product;
use App\Models\ProductPackaging;
use App\Models\SellingUnit;

/**
 * Creates an independent company-owned copy of a product's configuration.
 *
 * Only reusable configuration is copied: identity fields, selling units and
 * packaging. Stock, costs, movements and history are never copied here — they
 * stay with whatever company already owns them and are repointed separately.
 */
class ProductCloneService
{
    /**
     * @param  array<int, float>  $priceOverrides  old selling_unit_id => company price
     * @return array{0: Product, 1: array<int, int>} the clone and old→new selling unit id map
     */
    public function cloneForCompany(Product $source, int $companyId, array $priceOverrides = []): array
    {
        $clone = new Product();
        $clone->forceFill([
            'organization_id' => $source->organization_id,
            'company_id' => $companyId,
            'template_id' => $source->template_id,
            'name' => $source->name,
            'sku' => $source->sku,
            'barcode' => $source->barcode,
            'category_id' => $source->category_id,
            'description' => $source->description,
            'product_type' => $source->product_type,
            'base_unit_id' => $source->base_unit_id,
            'track_inventory' => $source->track_inventory,
            'low_stock_threshold' => $source->low_stock_threshold,
            'default_purchase_cost' => $source->default_purchase_cost,
            'opening_cost' => $source->opening_cost,
            'stock_quantity' => 0,
            'uncosted_qty' => 0,
            'average_cost' => null,
            'last_purchase_cost' => null,
            'status' => 'out-of-stock',
            'allow_negative_stock' => $source->allow_negative_stock,
            'supplier_name' => $source->supplier_name,
            'location' => $source->location,
            'created_by' => $source->created_by,
        ]);
        $clone->save();

        $packagingMap = $this->clonePackaging($source, $clone);
        $unitMap = $this->cloneSellingUnits($source, $clone, $packagingMap, $priceOverrides);

        return [$clone, $unitMap];
    }

    /**
     * @return array<int, int> old packaging id => new packaging id
     */
    private function clonePackaging(Product $source, Product $clone): array
    {
        $map = [];

        foreach (ProductPackaging::where('product_id', $source->id)->get() as $packaging) {
            $copy = ProductPackaging::create([
                'product_id' => $clone->id,
                'container_unit_id' => $packaging->container_unit_id,
                'contains_unit_id' => $packaging->contains_unit_id,
                'quantity' => $packaging->quantity,
                'level' => $packaging->level,
            ]);

            $map[$packaging->id] = $copy->id;
        }

        return $map;
    }

    /**
     * @param  array<int, int>  $packagingMap
     * @param  array<int, float>  $priceOverrides
     * @return array<int, int> old selling unit id => new selling unit id
     */
    private function cloneSellingUnits(Product $source, Product $clone, array $packagingMap, array $priceOverrides): array
    {
        $map = [];

        foreach (SellingUnit::where('product_id', $source->id)->get() as $unit) {
            $copy = SellingUnit::create([
                'product_id' => $clone->id,
                'name' => $unit->name,
                'unit_id' => $unit->unit_id,
                'quantity' => $unit->quantity,
                'sale_price' => $priceOverrides[$unit->id] ?? $unit->sale_price,
                'barcode' => $unit->barcode,
                'sku' => $unit->sku,
                'is_default' => $unit->is_default,
                'product_unit_id' => $unit->product_unit_id,
                'packaging_id' => $unit->packaging_id === null ? null : ($packagingMap[$unit->packaging_id] ?? null),
            ]);

            $map[$unit->id] = $copy->id;
        }

        return $map;
    }

    /**
     * Point a company's existing stock row at the given product id.
     */
    public function repointStock(int $companyId, int $fromProductId, int $toProductId): void
    {
        CompanyProductStock::forCompany($companyId)
            ->where('product_id', $fromProductId)
            ->update(['product_id' => $toProductId]);
    }
}
