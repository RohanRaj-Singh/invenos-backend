<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WarehouseTransferReceiptItem extends Model
{
    protected $fillable = [
        'receipt_id', 'transfer_item_id', 'quantity_received', 'quantity_damaged',
        'quantity_missing', 'quantity_rejected', 'destination_quantity_received',
        'destination_unit_factor', 'destination_unit_cost',
        'destination_inventory_transaction_id', 'purchase_cost_applied',
        'selling_price_update', 'notes',
    ];

    protected $casts = [
        'quantity_received' => 'float',
        'quantity_damaged' => 'float',
        'quantity_missing' => 'float',
        'quantity_rejected' => 'float',
        'destination_quantity_received' => 'float',
        'destination_unit_factor' => 'float',
        'destination_unit_cost' => 'float',
        'purchase_cost_applied' => 'boolean',
        'selling_price_update' => 'float',
    ];

    public function receipt()
    {
        return $this->belongsTo(WarehouseTransferReceipt::class, 'receipt_id');
    }

    public function transferItem()
    {
        return $this->belongsTo(WarehouseTransferItem::class, 'transfer_item_id');
    }

    public function destinationInventoryTransaction()
    {
        return $this->belongsTo(InventoryTransaction::class, 'destination_inventory_transaction_id');
    }
}
