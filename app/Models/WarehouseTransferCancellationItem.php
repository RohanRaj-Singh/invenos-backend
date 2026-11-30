<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WarehouseTransferCancellationItem extends Model
{
    protected $fillable = [
        'cancellation_id', 'transfer_item_id', 'quantity_cancelled',
        'original_transfer_unit_cost', 'source_inventory_transaction_id',
    ];

    protected $casts = [
        'quantity_cancelled' => 'float',
        'original_transfer_unit_cost' => 'float',
    ];

    public function cancellation()
    {
        return $this->belongsTo(WarehouseTransferCancellation::class, 'cancellation_id');
    }

    public function transferItem()
    {
        return $this->belongsTo(WarehouseTransferItem::class, 'transfer_item_id');
    }

    public function sourceInventoryTransaction()
    {
        return $this->belongsTo(InventoryTransaction::class, 'source_inventory_transaction_id');
    }
}
