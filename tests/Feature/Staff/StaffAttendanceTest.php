<?php

namespace Tests\Feature\Staff;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Staff\Services\AttendanceService;
use App\Models\Company;
use App\Models\StaffAttendance;
use App\Models\StaffProfile;
use App\Models\User;
use Tests\Feature\Company\CompanyTestCase;

class StaffAttendanceTest extends CompanyTestCase
{
    private Company $company;

    private User $admin;

    private StaffProfile $staff;

    protected function setUp(): void
    {
        parent::setUp();

        $this->company = $this->company($this->organization('ATT'), 'ATT-A');
        $this->admin = $this->user();
        $this->member($this->admin, $this->company, CompanyRole::Admin);

        $this->staff = StaffProfile::create([
            'company_id' => $this->company->id,
            'display_name' => 'Attendance Worker',
            'category' => 'employee',
            'relationship' => 'internal',
        ]);
    }

    public function test_one_record_per_day_is_updated_not_duplicated(): void
    {
        $this->mark('present', '09:00', '18:00')->assertRedirect();
        $this->mark('leave')->assertRedirect();

        $rows = StaffAttendance::forCompany($this->company->id)->get();

        $this->assertCount(1, $rows);
        $this->assertSame('leave', $rows->first()->status);
    }

    public function test_month_summary_counts_each_status(): void
    {
        $month = now()->format('Y-m');
        $service = app(AttendanceService::class);

        $service->mark($this->staff, $month.'-01', 'present', null, null, $this->admin);
        $service->mark($this->staff, $month.'-02', 'absent', null, null, $this->admin);
        $service->mark($this->staff, $month.'-03', 'half_day', null, null, $this->admin);

        $summary = $service->monthSummary($this->staff->fresh(), $month);

        $this->assertSame(3, $summary['recorded_days']);
        $this->assertSame(1, $summary['present']);
        $this->assertSame(1, $summary['absent']);
        $this->assertSame(1, $summary['half_day']);
    }

    public function test_a_staff_member_from_another_company_is_rejected(): void
    {
        $otherCompany = $this->company($this->company->organization, 'ATT-B');
        $foreign = StaffProfile::create([
            'company_id' => $otherCompany->id,
            'display_name' => 'Foreign Worker',
            'category' => 'worker',
            'relationship' => 'external',
        ]);

        $this->actingInCompany($this->admin, $this->company)
            ->post('/staff/attendance', [
                'date' => now()->toDateString(),
                'entries' => [['staff_profile_id' => $foreign->id, 'status' => 'present']],
            ])
            ->assertNotFound();

        $this->assertSame(0, StaffAttendance::forCompany($this->company->id)->count());
    }

    private function mark(string $status, ?string $checkIn = null, ?string $checkOut = null): \Illuminate\Testing\TestResponse
    {
        return $this->actingInCompany($this->admin, $this->company)
            ->post('/staff/attendance', [
                'date' => now()->toDateString(),
                'entries' => [[
                    'staff_profile_id' => $this->staff->id,
                    'status' => $status,
                    'check_in' => $checkIn,
                    'check_out' => $checkOut,
                ]],
            ]);
    }
}
