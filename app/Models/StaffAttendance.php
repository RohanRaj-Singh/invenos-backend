<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffAttendance extends Model
{
    use BelongsToCompany;

    public const STATUSES = ['present', 'absent', 'leave', 'half_day', 'holiday'];

    protected $table = 'staff_attendance';

    protected $fillable = [
        'company_id', 'staff_profile_id', 'date', 'status', 'check_in', 'check_out',
        'notes', 'recorded_by',
    ];

    protected $casts = ['date' => 'date'];

    public function staff(): BelongsTo
    {
        return $this->belongsTo(StaffProfile::class, 'staff_profile_id');
    }

    public function recordedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
