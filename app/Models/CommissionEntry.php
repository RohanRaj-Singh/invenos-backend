<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommissionEntry extends Model
{
    protected $fillable = [
        'calculation_id', 'sale_id', 'sale_date', 'rule_id', 'rate_type',
        'rate', 'base_amount', 'commission_amount', 'entry_type', 'notes',
    ];

    protected $casts = [
        'sale_date' => 'date',
        'rate' => 'float',
        'base_amount' => 'float',
        'commission_amount' => 'float',
    ];

    public function calculation(): BelongsTo
    {
        return $this->belongsTo(CommissionCalculation::class, 'calculation_id');
    }

    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class)->withTrashed();
    }
}
