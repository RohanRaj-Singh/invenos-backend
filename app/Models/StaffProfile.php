<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Workforce identity for a company.
 *
 * Not a login (see User) and not a commercial party (see Contact): it is the
 * staff record that may link to either or both. See
 * docs/implementation/phase-4-identity-architecture.md.
 */
class StaffProfile extends Model
{
    use BelongsToCompany, SoftDeletes;

    public const CATEGORIES = ['employee', 'worker', 'master', 'assignee', 'other'];

    public const RELATIONSHIPS = ['internal', 'external'];

    public const STATUSES = ['active', 'inactive', 'left'];

    protected $fillable = [
        'company_id', 'user_id', 'contact_id', 'staff_code', 'display_name',
        'category', 'relationship', 'designation', 'phone', 'email', 'cnic',
        'joined_on', 'left_on', 'status', 'notes', 'created_by',
    ];

    protected $casts = [
        'joined_on' => 'date',
        'left_on' => 'date',
    ];

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function salaryStructures(): HasMany
    {
        return $this->hasMany(StaffSalaryStructure::class, 'staff_profile_id');
    }

    public function attendance(): HasMany
    {
        return $this->hasMany(StaffAttendance::class, 'staff_profile_id');
    }

    public function ledgerEntries(): HasMany
    {
        return $this->hasMany(StaffLedgerEntry::class, 'staff_profile_id');
    }

    /**
     * "Internal" is derived from having a login account, not a manual field.
     */
    public function isInternal(): bool
    {
        return $this->user_id !== null;
    }

    public function latestSalary(): ?StaffSalaryStructure
    {
        return $this->salaryStructures
            ->sortByDesc(fn (StaffSalaryStructure $structure) => $structure->effective_from?->timestamp ?? 0)
            ->first();
    }
}
