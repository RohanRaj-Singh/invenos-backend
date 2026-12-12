<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StitchingMeasurementProfile extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'contact_id', 'garment_type_id', 'name', 'unit',
        'measurements', 'notes', 'created_by',
    ];

    protected $casts = [
        'measurements' => 'array',
    ];

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }

    public function garmentType(): BelongsTo
    {
        return $this->belongsTo(StitchingGarmentType::class, 'garment_type_id');
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(StitchingOrderItem::class, 'measurement_profile_id');
    }
}
