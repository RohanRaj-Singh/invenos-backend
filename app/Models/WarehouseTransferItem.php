<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WarehouseTransferItem extends Model
{
    protected $fillable = [
        'transfer_id', 'line_number', 'source_product_id', 'destination_product_id',
        'product_name', 'source_sku', 'source_unit_id', 'source_unit_name',
        'quantity_requested', 'quantity_dispatched', 'quantity_received',
        'quantity_damaged', 'quantity_missing', 'quantity_rejected', 'quantity_resolved',
        'entered_quantity', 'entered_unit_key', 'entered_unit_id', 'entered_unit_name',
        'conversion_factor', 'stock_unit_id', 'stock_unit_name',
        'transfer_unit_cost', 'destination_unit_id', 'destination_unit_name',
        'destination_unit_factor', 'destination_unit_cost',
        'source_inventory_transaction_id', 'notes',
    ];

    protected $casts = [
        'quantity_requested' => 'float',
        'quantity_dispatched' => 'float',
        'quantity_received' => 'float',
        'quantity_damaged' => 'float',
        'quantity_missing' => 'float',
        'quantity_rejected' => 'float',
        'quantity_resolved' => 'float',
        'entered_quantity' => 'float',
        'conversion_factor' => 'float',
        'transfer_unit_cost' => 'float',
        'destination_unit_factor' => 'float',
        'destination_unit_cost' => 'float',
    ];

    public function transfer()
    {
        return $this->belongsTo(WarehouseTransfer::class, 'transfer_id');
    }

    public function sourceProduct()
    {
        return $this->belongsTo(Product::class, 'source_product_id');
    }

    public function destinationProduct()
    {
        return $this->belongsTo(Product::class, 'destination_product_id');
    }

    public function sourceInventoryTransaction()
    {
        return $this->belongsTo(InventoryTransaction::class, 'source_inventory_transaction_id');
    }

    public function remainingDispatched(): float
    {
        return max(0, (float) $this->quantity_dispatched
            - (float) $this->quantity_received
            - (float) $this->quantity_damaged
            - (float) $this->quantity_missing
            - (float) $this->quantity_rejected);
    }

    public function isMapped(): bool
    {
        return $this->destination_product_id !== null
            && $this->destination_unit_factor !== null
            && $this->destination_unit_factor > 0;
    }

    /**
     * Quantity sent, expressed in the destination product's stock unit.
     */
    public function destinationQuantity(): float
    {
        return round((float) $this->quantity_dispatched * (float) ($this->destination_unit_factor ?: 1), 4);
    }

    /**
     * Human-readable entered quantity, falling back to the stock quantity for
     * records created before unit snapshots existed.
     */
    public function displayEnteredQuantity(): string
    {
        $quantity = (float) ($this->entered_quantity ?? $this->quantity_dispatched);
        $unit = $this->entered_unit_name ?: $this->stock_unit_name ?: $this->source_unit_name;

        $formatted = fmod($quantity, 1.0) === 0.0
            ? number_format($quantity, 0, '.', '')
            : rtrim(rtrim(number_format($quantity, 4, '.', ''), '0'), '.');

        return $formatted.' '.$unit;
    }
}
