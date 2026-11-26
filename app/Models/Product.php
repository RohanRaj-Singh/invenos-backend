<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use BelongsToCompany, SoftDeletes;

    /** Set by CompanyStockService::hydrate() before a stock-aware write. */
    public bool $companyStockHydrated = false;

    protected $attributes = [
        'stock_quantity' => 0,
        'status' => 'out-of-stock',
        'allow_negative_stock' => true,
    ];

    protected $fillable = [
        'organization_id', 'name', 'sku', 'barcode', 'category_id', 'description', 'product_type',
        'base_unit_id', 'track_inventory', 'stock_quantity', 'low_stock_threshold',
        'last_purchase_cost', 'default_purchase_cost', 'opening_cost', 'average_cost', 'uncosted_qty',
        'allow_negative_stock',
        'status', 'supplier_name', 'location', 'created_by',
    ];

    protected $casts = [
        'stock_quantity' => 'float',
        'low_stock_threshold' => 'float',
        'track_inventory' => 'boolean',
        'default_purchase_cost' => 'float',
        'last_purchase_cost' => 'float',
        'opening_cost' => 'float',
        'average_cost' => 'float',
        'uncosted_qty' => 'float',
        'allow_negative_stock' => 'boolean',
        'archived_at' => 'datetime',
    ];

    /**
     * Archived products are hidden from every listing, picker, report, alert and
     * total — an archived product must never look available. Surfaces that
     * legitimately need them opt back in with withArchived(): the product's own
     * page (so it can be unarchived), returns of archived products, the Recycle
     * Bin, SKU generation, and the inventory "Archived" filter.
     */
    protected static function booted(): void
    {
        static::addGlobalScope('notArchived', function (Builder $builder) {
            $builder->whereNull('products.archived_at');
        });

        static::creating(function (Product $product) {
            $company = app(\App\Domains\Company\CompanyContext::class)->company();

            if ($company !== null) {
                $product->company_id ??= $company->id;
                $product->organization_id ??= $company->organization_id;
            }
        });

        static::created(function (Product $product) {
            app(\App\Domains\Inventory\Services\CompanyStockService::class)
                ->syncFromProduct($product);
        });

        static::saved(function (Product $product) {
            $stockFieldsChanged = $product->wasChanged([
                'stock_quantity',
                'uncosted_qty',
                'average_cost',
                'last_purchase_cost',
                'status',
            ]);

            if ($product->companyStockHydrated || $stockFieldsChanged) {
                app(\App\Domains\Inventory\Services\CompanyStockService::class)
                    ->syncFromProduct($product);
            }
        });
    }

    /** Include archived products in the query. */
    public function scopeWithArchived(Builder $query): Builder
    {
        return $query->withoutGlobalScope('notArchived');
    }

    public function isArchived(): bool
    {
        return $this->archived_at !== null;
    }

    public function organization() { return $this->belongsTo(Organization::class); }
    public function company() { return $this->belongsTo(Company::class); }
    public function template() { return $this->belongsTo(ProductTemplate::class, 'template_id'); }
    public function category() { return $this->belongsTo(Category::class); }
    public function sellingUnits() { return $this->hasMany(SellingUnit::class); }
    public function packaging() { return $this->hasMany(ProductPackaging::class); }
    public function inventoryTransactions() { return $this->hasMany(InventoryTransaction::class); }
    public function deletedBy() { return $this->belongsTo(\App\Models\User::class, 'deleted_by'); }

    /**
     * Resolved display name for the base unit.
     * E.g. 'kg' → 'Kilogram (kg)', 'capsule' → 'Capsule'
     * Every frontend page should use this instead of resolving in JS.
     */
    public function getBaseUnitNameAttribute(): string
    {
        return app(\App\Domains\Products\Services\ProductUnitService::class)
            ->resolveDisplayUnit($this->base_unit_id);
    }

    /**
     * Get derived selling units only (those generated from packaging).
     */
    public function derivedSellingUnits()
    {
        return $this->sellingUnits()->whereNotNull('packaging_id');
    }

    /**
     * Get custom selling units only (those NOT generated from packaging).
     */
    public function customSellingUnits()
    {
        return $this->sellingUnits()->whereNull('packaging_id');
    }
}
