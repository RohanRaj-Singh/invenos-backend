<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WarehouseTransferReceipt extends Model
{
    protected $fillable = ['transfer_id', 'receipt_key', 'received_by', 'received_at', 'notes'];

    protected $casts = ['received_at' => 'datetime'];

    public function transfer()
    {
        return $this->belongsTo(WarehouseTransfer::class, 'transfer_id');
    }

    public function items()
    {
        return $this->hasMany(WarehouseTransferReceiptItem::class, 'receipt_id');
    }

    public function receivedBy()
    {
        return $this->belongsTo(User::class, 'received_by');
    }
}
