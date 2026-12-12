<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StitchingOrderEvent extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = [
        'stitching_order_id', 'type', 'from_value', 'to_value', 'meta',
        'notes', 'user_id', 'created_at',
    ];

    protected $casts = [
        'meta' => 'array',
        'created_at' => 'datetime',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(StitchingOrder::class, 'stitching_order_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }
}
