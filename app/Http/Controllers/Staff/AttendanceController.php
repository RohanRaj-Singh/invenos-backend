<?php

namespace App\Http\Controllers\Staff;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\CompanyContext;
use App\Domains\Staff\Services\AttendanceService;
use App\Http\Controllers\Controller;
use App\Models\StaffAttendance;
use App\Models\StaffProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceController extends Controller
{
    public function index(Request $request, AttendanceService $attendance): Response
    {
        $company = app(CompanyContext::class)->requireCompany();
        $date = $request->input('date') ?: now()->toDateString();

        return Inertia::render('Staff/Attendance', [
            'date' => $date,
            'rows' => $attendance->forDate($date),
            'statuses' => StaffAttendance::STATUSES,
            'canManage' => app(AuthorizationService::class)
                ->companyAllows($request->user(), $company, 'staff.manage'),
        ]);
    }

    public function store(Request $request, AttendanceService $attendance): RedirectResponse
    {
        $data = $request->validate([
            'date' => ['required', 'date'],
            'entries' => ['required', 'array', 'min:1'],
            'entries.*.staff_profile_id' => ['required', 'integer'],
            'entries.*.status' => ['required', Rule::in(StaffAttendance::STATUSES)],
            'entries.*.check_in' => ['nullable', 'string', 'max:10'],
            'entries.*.check_out' => ['nullable', 'string', 'max:10'],
            'entries.*.notes' => ['nullable', 'string', 'max:255'],
        ]);

        $company = app(CompanyContext::class)->requireCompany();

        foreach ($data['entries'] as $entry) {
            $staff = StaffProfile::forCompany($company->id)->findOrFail((int) $entry['staff_profile_id']);

            $attendance->mark(
                $staff,
                $data['date'],
                $entry['status'],
                $entry['check_in'] ?? null,
                $entry['check_out'] ?? null,
                $request->user(),
                $entry['notes'] ?? null,
            );
        }

        return back()->with('success', 'Attendance saved.');
    }
}
