<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WarehouseTransfer extends Model
{
    public const STATUS_SENT = 'sent';
    public const STATUS_CONFIRMED = 'confirmed';
    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'organization_id', 'source_company_id', 'destination_company_id',
        'transfer_number', 'status', 'idempotency_key', 'notes',
        'total_transfer_value', 'created_by', 'dispatched_by', 'cancelled_by',
        'confirmed_by', 'dispatched_at', 'cancelled_at', 'confirmed_at',
    ];

    protected $casts = [
        'total_transfer_value' => 'float',
        'dispatched_at' => 'datetime',
        'cancelled_at' => 'datetime',
        'confirmed_at' => 'datetime',
    ];

    public function sourceCompany()
    {
        return $this->belongsTo(Company::class, 'source_company_id');
    }

    public function destinationCompany()
    {
        return $this->belongsTo(Company::class, 'destination_company_id');
    }

    public function organization()
    {
        return $this->belongsTo(Organization::class);
    }

    public function items()
    {
        return $this->hasMany(WarehouseTransferItem::class, 'transfer_id')->orderBy('line_number');
    }

    public function receipts()
    {
        return $this->hasMany(WarehouseTransferReceipt::class, 'transfer_id');
    }

    public function cancellations()
    {
        return $this->hasMany(WarehouseTransferCancellation::class, 'transfer_id');
    }

    public function discrepancies()
    {
        return $this->hasMany(WarehouseTransferDiscrepancy::class, 'transfer_id');
    }

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function dispatchedBy()
    {
        return $this->belongsTo(User::class, 'dispatched_by');
    }

    public function confirmedBy()
    {
        return $this->belongsTo(User::class, 'confirmed_by');
    }

    public function scopeForCompany($query, int $companyId)
    {
        return $query->where(function ($inner) use ($companyId) {
            $inner->where('source_company_id', $companyId)
                ->orWhere('destination_company_id', $companyId);
        });
    }

    public function scopeOutgoingForCompany($query, int $companyId)
    {
        return $query->where('source_company_id', $companyId);
    }

    public function scopeIncomingForCompany($query, int $companyId)
    {
        return $query->where('destination_company_id', $companyId);
    }

    public function isSent(): bool
    {
        return $this->status === self::STATUS_SENT;
    }

    public function isConfirmed(): bool
    {
        return $this->status === self::STATUS_CONFIRMED;
    }
}
