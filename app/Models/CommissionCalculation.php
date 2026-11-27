<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CommissionCalculation extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'user_id', 'period_start', 'period_end', 'status',
        'total_base', 'total_commission', 'calculated_at', 'approved_at', 'approved_by',
        'paid_at', 'paid_by', 'paid_amount', 'payment_reference', 'void_reason', 'supersedes_id', 'created_by',
    ];

    protected $casts = [
        'period_start' => 'date',
        'period_end' => 'date',
        'total_base' => 'float',
        'total_commission' => 'float',
        'paid_amount' => 'float',
        'calculated_at' => 'datetime',
        'approved_at' => 'datetime',
        'paid_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function entries(): HasMany
    {
        return $this->hasMany(CommissionEntry::class, 'calculation_id');
    }

    public function adjustments(): HasMany
    {
        return $this->hasMany(CommissionAdjustment::class, 'calculation_id');
    }

    public function isLocked(): bool
    {
        return in_array($this->status, ['paid', 'void'], true);
    }
}
