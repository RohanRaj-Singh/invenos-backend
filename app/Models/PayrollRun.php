<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PayrollRun extends Model
{
    use BelongsToCompany;

    public const STATUSES = ['draft', 'approved', 'paid', 'void'];

    protected $fillable = [
        'company_id', 'period_start', 'period_end', 'status', 'total_earned',
        'total_paid', 'approved_by', 'approved_at', 'notes',
    ];

    protected $casts = [
        'period_start' => 'date',
        'period_end' => 'date',
        'total_earned' => 'float',
        'total_paid' => 'float',
        'approved_at' => 'datetime',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(PayrollItem::class);
    }
}
