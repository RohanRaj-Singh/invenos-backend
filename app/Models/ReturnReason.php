<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class ReturnReason extends Model
{
    use BelongsToOrganization;

    protected $fillable = [
        'organization_id', 'type', 'code', 'label', 'sort_order', 'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function organization() { return $this->belongsTo(Organization::class); }

    public function scopeSale($query)
    {
        return $query->where('type', 'sale');
    }

    public function scopePurchase($query)
    {
        return $query->where('type', 'purchase');
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
