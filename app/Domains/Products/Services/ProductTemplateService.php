<?php

namespace App\Domains\Products\Services;

use App\Models\Product;
use App\Models\ProductPackaging;
use App\Models\ProductTemplate;
use App\Models\ProductTemplatePackaging;
use App\Models\ProductTemplateSellingUnit;
use App\Models\SellingUnit;

/**
 * Turns an operational product into a reusable organization catalog template.
 *
 * Publishing is a copy, never a transfer: the source product is untouched, and
 * the template carries no stock, cost, supplier, sales or purchase data.
 */
class ProductTemplateService
{
    /**
     * Fields that must never reach a template.
     */
    public const FORBIDDEN_FIELDS = [
        'stock_quantity', 'uncosted_qty', 'average_cost', 'last_purchase_cost',
        'status', 'default_purchase_cost', 'opening_cost', 'supplier_name', 'location',
    ];

    public function createFromProduct(Product $product, ?int $createdBy = null): ProductTemplate
    {
        $template = ProductTemplate::create([
            'organization_id' => $product->organization_id,
            'name' => $product->name,
            'sku' => $product->sku,
            'barcode' => $product->barcode,
            'category_name' => $product->category?->name,
            'description' => $product->description,
            'base_unit_id' => $product->base_unit_id,
            'track_inventory' => $product->track_inventory ?? true,
            'is_active' => true,
            'created_by' => $createdBy,
            'source_product_id' => $product->id,
        ]);

        foreach (SellingUnit::where('product_id', $product->id)->get() as $unit) {
            ProductTemplateSellingUnit::create([
                'template_id' => $template->id,
                'name' => $unit->name,
                'unit_id' => $unit->unit_id,
                'quantity' => $unit->quantity,
                'sale_price' => $unit->sale_price,
                'barcode' => $unit->barcode,
                'sku' => $unit->sku,
                'is_default' => $unit->is_default,
                'product_unit_id' => $unit->product_unit_id,
            ]);
        }

        foreach (ProductPackaging::where('product_id', $product->id)->get() as $packaging) {
            ProductTemplatePackaging::create([
                'template_id' => $template->id,
                'container_unit_id' => $packaging->container_unit_id,
                'contains_unit_id' => $packaging->contains_unit_id,
                'quantity' => $packaging->quantity,
                'level' => $packaging->level,
            ]);
        }

        return $template;
    }

    public function createFromPayload(array $data, ?int $createdBy = null): ProductTemplate
    {
        $template = ProductTemplate::create([
            'organization_id' => $data['organization_id'],
            'name' => $data['name'],
            'sku' => $data['sku'] ?? null,
            'barcode' => $data['barcode'] ?? null,
            'category_name' => $data['category_name'] ?? null,
            'description' => $data['description'] ?? null,
            'base_unit_id' => $data['base_unit_id'] ?? 'piece',
            'track_inventory' => $data['track_inventory'] ?? true,
            'is_active' => true,
            'created_by' => $createdBy,
        ]);

        $this->syncChildren($template, $data['selling_units'] ?? [], $data['packaging'] ?? []);

        return $template;
    }

    public function updateFromPayload(ProductTemplate $template, array $data): void
    {
        $template->fill(array_intersect_key($data, array_flip([
            'name', 'sku', 'barcode', 'category_name', 'description', 'base_unit_id', 'track_inventory',
        ])))->save();

        $this->syncChildren(
            $template,
            $data['selling_units'] ?? [],
            $data['packaging'] ?? [],
            replace: true,
        );
    }

    private function syncChildren(ProductTemplate $template, array $units, array $packaging, bool $replace = false): void
    {
        if ($replace) {
            $template->sellingUnits()->delete();
            $template->packaging()->delete();
        }

        foreach ($packaging as $level) {
            ProductTemplatePackaging::create([
                'template_id' => $template->id,
                'container_unit_id' => $level['container_unit_id'],
                'contains_unit_id' => $level['contains_unit_id'],
                'quantity' => $level['quantity'],
                'level' => $level['level'],
            ]);
        }

        foreach ($units as $unit) {
            ProductTemplateSellingUnit::create([
                'template_id' => $template->id,
                'name' => $unit['name'],
                'unit_id' => $unit['unit_id'] ?? $unit['name'],
                'quantity' => $unit['quantity'] ?? 1,
                'sale_price' => $unit['sale_price'] ?? 0,
                'barcode' => $unit['barcode'] ?? null,
                'sku' => $unit['sku'] ?? null,
                'is_default' => $unit['is_default'] ?? false,
                'product_unit_id' => $unit['product_unit_id'] ?? null,
            ]);
        }
    }

    public function categoryName(?int $categoryId, ?int $organizationId = null): ?string
    {
        if ($categoryId === null) {
            return null;
        }

        return \App\Models\Category::withoutGlobalScope('organization')
            ->where('organization_id', $organizationId)
            ->whereKey($categoryId)
            ->value('name');
    }

    /**
     * Create a new company-owned product from a template.
     *
     * This is a clone, not a link: the product owns its own copy of every
     * field, unit and packaging level. It starts with zero stock and no cost.
     * Importing the same template twice returns the existing product.
     */
    public function cloneIntoCompany(ProductTemplate $template, int $companyId): Product
    {
        $existing = Product::withoutGlobalScopes()
            ->where('company_id', $companyId)
            ->where('template_id', $template->id)
            ->first();

        if ($existing !== null) {
            return $existing;
        }

        $product = new Product();
        $product->forceFill([
            'organization_id' => $template->organization_id,
            'company_id' => $companyId,
            'template_id' => $template->id,
            'name' => $template->name,
            'sku' => $this->uniqueSkuForCompany($template->sku, $companyId),
            'barcode' => $template->barcode,
            'category_id' => $this->resolveCategory($template->category_name, $template->organization_id),
            'description' => $template->description,
            'product_type' => 'simple',
            'base_unit_id' => $template->base_unit_id,
            'track_inventory' => $template->track_inventory ?? true,
            'stock_quantity' => 0,
            'uncosted_qty' => 0,
            'average_cost' => null,
            'last_purchase_cost' => null,
            'status' => 'out-of-stock',
            'allow_negative_stock' => true,
        ]);
        $product->save();

        foreach ($template->packaging as $packaging) {
            ProductPackaging::create([
                'product_id' => $product->id,
                'container_unit_id' => $packaging->container_unit_id,
                'contains_unit_id' => $packaging->contains_unit_id,
                'quantity' => $packaging->quantity,
                'level' => $packaging->level,
            ]);
        }

        foreach ($template->sellingUnits as $unit) {
            SellingUnit::create([
                'product_id' => $product->id,
                'name' => $unit->name,
                'unit_id' => $unit->unit_id,
                'quantity' => $unit->quantity,
                'sale_price' => $unit->sale_price,
                'barcode' => $unit->barcode,
                'sku' => $unit->sku,
                'is_default' => $unit->is_default,
                'product_unit_id' => $unit->product_unit_id,
            ]);
        }

        return $product;
    }

    /**
     * Match the template category name to a category in the organization,
     * creating it when missing. Categories are not copied by id, so a company
     * never inherits a template's category identity.
     */
    private function resolveCategory(?string $name, ?int $organizationId): ?int
    {
        if ($name === null || trim($name) === '') {
            return null;
        }

        $category = \App\Models\Category::withoutGlobalScope('organization')
            ->where('organization_id', $organizationId)
            ->where('name', $name)
            ->first();

        if ($category === null) {
            $category = \App\Models\Category::create([
                'organization_id' => $organizationId,
                'name' => $name,
            ]);
        }

        return $category->id;
    }

    /**
     * Keep the cloned SKU unique within the destination company.
     */
    private function uniqueSkuForCompany(?string $sku, int $companyId): ?string
    {
        if ($sku === null || $sku === '') {
            return $sku;
        }

        $candidate = $sku;
        $counter = 1;

        while (Product::withoutGlobalScopes()
            ->where('company_id', $companyId)
            ->where('sku', $candidate)
            ->exists()) {
            $candidate = $sku . '-' . $counter++;
        }

        return $candidate;
    }
}
