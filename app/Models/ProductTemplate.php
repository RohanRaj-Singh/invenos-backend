<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A reusable organization catalog snapshot.
 *
 * It is not an operational product: it has no stock, no cost and no history.
 * Importing it clones a new company-owned Product and never links back live.
 */
class ProductTemplate extends Model
{
    use BelongsToOrganization, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'name',
        'sku',
        'barcode',
        'category_name',
        'description',
        'image_url',
        'base_unit_id',
        'track_inventory',
        'is_active',
        'retired_at',
        'created_by',
        'source_product_id',
    ];

    protected $casts = [
        'track_inventory' => 'boolean',
        'is_active' => 'boolean',
        'retired_at' => 'datetime',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function sellingUnits(): HasMany
    {
        return $this->hasMany(ProductTemplateSellingUnit::class, 'template_id');
    }

    public function packaging(): HasMany
    {
        return $this->hasMany(ProductTemplatePackaging::class, 'template_id');
    }

    /** Informational only — never a live relationship to a company product. */
    public function sourceProduct(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'source_product_id');
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class, 'template_id');
    }

    public function isRetired(): bool
    {
        return $this->retired_at !== null;
    }
}
