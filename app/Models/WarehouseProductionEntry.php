<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WarehouseProductionEntry extends Model
{
    use BelongsToCompany;

    public const STATUS_POSTED = 'posted';
    public const STATUS_REVERSED = 'reversed';

    protected $fillable = [
        'company_id', 'entry_number', 'product_id', 'production_date', 'quantity',
        'entered_quantity', 'entered_unit_key', 'entered_unit_id', 'entered_unit_name',
        'conversion_factor', 'stock_unit_id',
        'base_cost', 'packaging_cost', 'labour_cost', 'other_cost',
        'total_cost', 'unit_cost',
        'previous_stock_quantity', 'previous_average_cost', 'previous_uncosted_qty',
        'status', 'inventory_transaction_id', 'idempotency_key',
        'created_by', 'posted_at', 'reversed_at', 'reversed_by', 'reverse_reason', 'notes',
    ];

    protected $casts = [
        'production_date' => 'date',
        'quantity' => 'float',
        'entered_quantity' => 'float',
        'conversion_factor' => 'float',
        'base_cost' => 'float',
        'packaging_cost' => 'float',
        'labour_cost' => 'float',
        'other_cost' => 'float',
        'total_cost' => 'float',
        'unit_cost' => 'float',
        'previous_stock_quantity' => 'float',
        'previous_average_cost' => 'float',
        'previous_uncosted_qty' => 'float',
        'posted_at' => 'datetime',
        'reversed_at' => 'datetime',
    ];

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function inventoryTransaction(): BelongsTo
    {
        return $this->belongsTo(InventoryTransaction::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function reversedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reversed_by');
    }
}
