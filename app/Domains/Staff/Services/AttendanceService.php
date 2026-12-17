<?php

namespace App\Domains\Staff\Services;

use App\Models\StaffAttendance;
use App\Models\StaffProfile;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

/**
 * Daily attendance. A status is a record, not a deduction: no penalty is
 * applied here (deduction policy is a Phase 8 business decision not yet made).
 */
class AttendanceService
{
    public function forDate(string $date): array
    {
        $staff = StaffProfile::query()
            ->where('status', 'active')
            ->orderBy('display_name')
            ->get(['id', 'display_name', 'category', 'relationship']);

        $rows = StaffAttendance::query()
            ->where('date', $date)
            ->get()
            ->keyBy('staff_profile_id');

        return $staff->map(function (StaffProfile $person) use ($rows) {
            $row = $rows[$person->id] ?? null;

            return [
                'staff_profile_id' => $person->id,
                'display_name' => $person->display_name,
                'category' => $person->category,
                'relationship' => $person->relationship,
                'status' => $row?->status,
                'check_in' => $row?->check_in,
                'check_out' => $row?->check_out,
                'notes' => $row?->notes,
            ];
        })->all();
    }

    public function mark(
        StaffProfile $staff,
        string $date,
        string $status,
        ?string $checkIn,
        ?string $checkOut,
        User $actor,
        ?string $notes = null,
    ): StaffAttendance {
        if (! in_array($status, StaffAttendance::STATUSES, true)) {
            throw ValidationException::withMessages(['status' => 'Unknown attendance status.']);
        }

        // One row per person per day; re-marking the day corrects it.
        return StaffAttendance::updateOrCreate(
            [
                'company_id' => $staff->company_id,
                'staff_profile_id' => $staff->id,
                'date' => $date,
            ],
            [
                'status' => $status,
                'check_in' => $checkIn ?: null,
                'check_out' => $checkOut ?: null,
                'notes' => $notes,
                'recorded_by' => $actor->id,
            ],
        );
    }

    /**
     * @return array<string, int>
     */
    public function monthSummary(StaffProfile $staff, string $month): array
    {
        $start = Carbon::parse($month.'-01');
        $rows = StaffAttendance::query()
            ->where('staff_profile_id', $staff->id)
            ->whereBetween('date', [$start->format('Y-m-d'), $start->copy()->endOfMonth()->format('Y-m-d')])
            ->get();

        $summary = ['recorded_days' => $rows->count()];

        foreach (StaffAttendance::STATUSES as $status) {
            $summary[$status] = $rows->where('status', $status)->count();
        }

        return $summary;
    }
}
