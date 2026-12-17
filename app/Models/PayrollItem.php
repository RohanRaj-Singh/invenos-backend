<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PayrollItem extends Model
{
    protected $fillable = [
        'payroll_run_id', 'staff_profile_id', 'monthly_salary', 'salary_earned',
        'adjustments', 'deductions', 'net_payable', 'paid_amount',
        'staff_earned_entry_id', 'staff_paid_entry_id', 'status',
    ];

    protected $casts = [
        'monthly_salary' => 'float',
        'salary_earned' => 'float',
        'adjustments' => 'float',
        'deductions' => 'float',
        'net_payable' => 'float',
        'paid_amount' => 'float',
    ];

    public function run(): BelongsTo
    {
        return $this->belongsTo(PayrollRun::class, 'payroll_run_id');
    }

    public function staff(): BelongsTo
    {
        return $this->belongsTo(StaffProfile::class, 'staff_profile_id');
    }
}
