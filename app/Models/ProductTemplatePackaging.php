<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductTemplatePackaging extends Model
{
    protected $table = 'product_template_packaging';

    protected $fillable = [
        'template_id', 'container_unit_id', 'contains_unit_id', 'quantity', 'level',
    ];

    protected $casts = [
        'quantity' => 'float',
        'level' => 'integer',
    ];

    public function template(): BelongsTo
    {
        return $this->belongsTo(ProductTemplate::class, 'template_id');
    }

    public function containerUnit(): BelongsTo
    {
        return $this->belongsTo(ProductUnit::class, 'container_unit_id');
    }

    public function containsUnit(): BelongsTo
    {
        return $this->belongsTo(ProductUnit::class, 'contains_unit_id');
    }
}
