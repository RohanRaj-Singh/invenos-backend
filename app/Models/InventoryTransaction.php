<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;

class InventoryTransaction extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'product_id', 'type', 'quantity', 'unit_cost', 'unit', 'packaging_name',
        'packaging_quantity', 'date', 'document_date', 'reference', 'notes', 'user',
        'running_balance', 'previous_balance', 'reference_type', 'reference_id', 'idempotency_key',
        'transfer_id', 'transfer_item_id', 'transfer_receipt_id',
    ];
    protected $casts = [
        'date' => 'date', 'document_date' => 'date', 'quantity' => 'float',
        'unit_cost' => 'float', 'packaging_quantity' => 'float',
        'running_balance' => 'float', 'previous_balance' => 'float',
    ];
    public function company() { return $this->belongsTo(Company::class); }
    public function product() { return $this->belongsTo(Product::class); }
    public function transfer() { return $this->belongsTo(WarehouseTransfer::class, 'transfer_id'); }
    public function transferItem() { return $this->belongsTo(WarehouseTransferItem::class, 'transfer_item_id'); }
    public function transferReceipt() { return $this->belongsTo(WarehouseTransferReceipt::class, 'transfer_receipt_id'); }
}
