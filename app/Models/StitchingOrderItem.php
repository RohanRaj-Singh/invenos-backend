<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StitchingOrderItem extends Model
{
    protected $fillable = [
        'stitching_order_id', 'garment_type_id', 'garment_name', 'quantity',
        'unit_price', 'additional_charges', 'discount_amount', 'line_total',
        'measurement_profile_id', 'measurements', 'fabric_description',
        'design_notes', 'item_notes', 'sort_order',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'unit_price' => 'decimal:2',
        'additional_charges' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'line_total' => 'decimal:2',
        'measurements' => 'array',
        'sort_order' => 'integer',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(StitchingOrder::class, 'stitching_order_id');
    }

    public function garmentType(): BelongsTo
    {
        return $this->belongsTo(StitchingGarmentType::class, 'garment_type_id');
    }

    public function measurementProfile(): BelongsTo
    {
        return $this->belongsTo(StitchingMeasurementProfile::class, 'measurement_profile_id');
    }
}
