<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WarehouseTransferCancellation extends Model
{
    protected $fillable = ['transfer_id', 'cancellation_key', 'cancelled_by', 'cancelled_at', 'reason', 'notes'];

    protected $casts = ['cancelled_at' => 'datetime'];

    public function transfer()
    {
        return $this->belongsTo(WarehouseTransfer::class, 'transfer_id');
    }

    public function items()
    {
        return $this->hasMany(WarehouseTransferCancellationItem::class, 'cancellation_id');
    }

    public function cancelledBy()
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }
}
