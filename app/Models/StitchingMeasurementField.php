<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StitchingMeasurementField extends Model
{
    protected $fillable = [
        'garment_type_id', 'code', 'label', 'unit', 'help_text', 'sort_order', 'is_required', 'is_active',
    ];

    protected $casts = [
        'sort_order' => 'integer',
        'is_required' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function garmentType(): BelongsTo
    {
        return $this->belongsTo(StitchingGarmentType::class, 'garment_type_id');
    }
}
