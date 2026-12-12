<?php

namespace App\Models;

use App\Domains\Stitching\Enums\PaymentStatus;
use App\Domains\Stitching\Enums\Priority;
use App\Domains\Stitching\Enums\ProductionStatus;
use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StitchingOrder extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'order_number', 'order_sequence', 'contact_id',
        'customer_name', 'customer_phone', 'tailor_id', 'tailor_name',
        'order_date', 'expected_delivery_date', 'priority', 'production_status',
        'payment_status', 'stitching_charges', 'stitching_charges_override', 'additional_charges', 'discount',
        'total_amount', 'paid_amount', 'outstanding_balance',
        'customer_instructions', 'internal_notes', 'terms_snapshot',
        'tailor_assigned_at', 'tailor_notes', 'delivered_at', 'cancelled_at',
        'cancellation_reason', 'created_by',
    ];

    protected $casts = [
        'order_date' => 'date',
        'expected_delivery_date' => 'date',
        'priority' => Priority::class,
        'production_status' => ProductionStatus::class,
        'payment_status' => PaymentStatus::class,
        'stitching_charges' => 'decimal:2',
        'stitching_charges_override' => 'decimal:2',
        'additional_charges' => 'decimal:2',
        'discount' => 'decimal:2',
        'total_amount' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'outstanding_balance' => 'decimal:2',
        'tailor_assigned_at' => 'datetime',
        'delivered_at' => 'datetime',
        'cancelled_at' => 'datetime',
        'order_sequence' => 'integer',
    ];

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }

    public function tailor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'tailor_id')->withTrashed();
    }

    public function items(): HasMany
    {
        return $this->hasMany(StitchingOrderItem::class)->orderBy('sort_order')->orderBy('id');
    }

    public function events(): HasMany
    {
        return $this->hasMany(StitchingOrderEvent::class);
    }

    public function isCancelled(): bool
    {
        return $this->production_status === ProductionStatus::Cancelled;
    }

    public function isDelivered(): bool
    {
        return $this->production_status === ProductionStatus::Delivered;
    }

    public function isTerminal(): bool
    {
        return $this->isCancelled() || $this->isDelivered();
    }

    public function refundDue(): string
    {
        return $this->isCancelled() ? (string) $this->paid_amount : '0.00';
    }
}
