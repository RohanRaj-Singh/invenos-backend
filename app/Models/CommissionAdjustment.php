<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommissionAdjustment extends Model
{
    protected $fillable = [
        'calculation_id', 'sale_id', 'amount', 'reason', 'source_reference', 'created_by',
        'settled_amount', 'recognized_at', 'settled_at', 'settled_by', 'settled_with_calculation_id',
    ];

    protected $casts = [
        'amount' => 'float',
        'settled_amount' => 'float',
        'recognized_at' => 'datetime',
        'settled_at' => 'datetime',
    ];

    public function remainingAmount(): float
    {
        return round((float) $this->amount - (float) $this->settled_amount, 2);
    }

    public function calculation(): BelongsTo
    {
        return $this->belongsTo(CommissionCalculation::class, 'calculation_id');
    }

    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class)->withTrashed();
    }
}
