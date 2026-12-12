<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StitchingGarmentType extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'name', 'code', 'catalog_key', 'description', 'is_active', 'sort_order',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function measurementFields(): HasMany
    {
        return $this->hasMany(StitchingMeasurementField::class, 'garment_type_id')
            ->orderBy('sort_order')
            ->orderBy('id');
    }

    public function activeMeasurementFields(): HasMany
    {
        return $this->measurementFields()->where('is_active', true);
    }

    public function measurementProfiles(): HasMany
    {
        return $this->hasMany(StitchingMeasurementProfile::class, 'garment_type_id');
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(StitchingOrderItem::class, 'garment_type_id');
    }
}
