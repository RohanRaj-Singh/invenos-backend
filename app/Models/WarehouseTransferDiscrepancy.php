<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WarehouseTransferDiscrepancy extends Model
{
    public const STATUS_PENDING = 'pending';
    public const STATUS_RESOLVED = 'resolved';

    protected $fillable = [
        'transfer_id', 'transfer_item_id', 'receipt_item_id', 'type', 'quantity',
        'owner_company_id', 'status', 'resolution', 'reason', 'resolved_by',
        'resolved_at', 'inventory_transaction_id',
    ];

    protected $casts = ['quantity' => 'float', 'resolved_at' => 'datetime'];

    public function transfer()
    {
        return $this->belongsTo(WarehouseTransfer::class, 'transfer_id');
    }

    public function transferItem()
    {
        return $this->belongsTo(WarehouseTransferItem::class, 'transfer_item_id');
    }

    public function receiptItem()
    {
        return $this->belongsTo(WarehouseTransferReceiptItem::class, 'receipt_item_id');
    }

    public function ownerCompany()
    {
        return $this->belongsTo(Company::class, 'owner_company_id');
    }

    public function inventoryTransaction()
    {
        return $this->belongsTo(InventoryTransaction::class, 'inventory_transaction_id');
    }

    public function resolvedBy()
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }
}
