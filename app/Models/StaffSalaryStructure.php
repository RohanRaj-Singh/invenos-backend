<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffSalaryStructure extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'staff_profile_id', 'monthly_salary', 'effective_from', 'notes', 'created_by',
    ];

    protected $casts = ['monthly_salary' => 'float', 'effective_from' => 'date'];

    public function staff(): BelongsTo
    {
        return $this->belongsTo(StaffProfile::class, 'staff_profile_id');
    }
}
