<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductTemplateSellingUnit extends Model
{
    protected $fillable = [
        'template_id', 'name', 'unit_id', 'quantity', 'sale_price',
        'barcode', 'sku', 'is_default', 'product_unit_id',
    ];

    protected $casts = [
        'quantity' => 'float',
        'sale_price' => 'float',
        'is_default' => 'boolean',
    ];

    public function template(): BelongsTo
    {
        return $this->belongsTo(ProductTemplate::class, 'template_id');
    }
}
