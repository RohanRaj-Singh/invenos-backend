<?php

namespace App\Http\Controllers;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Services\UserProvisioningService;
use App\Domains\Staff\Services\AttendanceService;
use App\Domains\Staff\Services\PayrollService;
use App\Domains\Staff\Services\SalaryPaymentService;
use App\Domains\Staff\Services\StaffLedgerService;
use App\Domains\Staff\Services\StaffService;
use App\Http\Requests\Staff\StaffProfileRequest;
use App\Models\Company;
use App\Models\StaffLedgerEntry;
use App\Models\StaffProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    public function index(Request $request, StaffService $staff, StaffLedgerService $ledger): Response
    {
        $company = app(CompanyContext::class)->requireCompany();

        $filters = [
            'search' => (string) $request->input('search', ''),
            'status' => $request->filled('status') ? (string) $request->input('status') : null,
        ];

        $rows = $staff->search($filters['search'], null, $filters['status']);

        return Inertia::render('Staff/Index', [
            'staff' => $rows->items(),
            // One grouped query instead of a ledger load per row.
            'balances' => $ledger->netBalances(collect($rows->items())->pluck('id')->all()),
            'meta' => [
                'current_page' => $rows->currentPage(),
                'last_page' => $rows->lastPage(),
                'per_page' => $rows->perPage(),
                'total' => $rows->total(),
            ],
            'filters' => $filters,
            'statuses' => StaffProfile::STATUSES,
            // Suggestions only: distinct values already used in this company.
            // Nothing is canonicalised or merged.
            'designations' => StaffProfile::forCompany($company->id)
                ->whereNotNull('designation')
                ->where('designation', '!=', '')
                ->distinct()
                ->orderBy('designation')
                ->pluck('designation')
                ->values()
                ->all(),
            'company' => $company->only(['id', 'name', 'code']),
            // Only accounts that can actually be linked (active members not
            // already attached to another staff profile in this company).
            'linkableUsers' => $company->users()
                ->wherePivot('status', 'active')
                ->whereNotIn('users.id', StaffProfile::query()->whereNotNull('user_id')->pluck('user_id'))
                ->orderBy('name')
                ->get(['users.id', 'users.name', 'users.username'])
                ->map(fn ($user) => ['id' => $user->id, 'name' => $user->name, 'username' => $user->username])
                ->values()
                ->all(),
            'canManage' => app(AuthorizationService::class)
                ->companyAllows($request->user(), $company, 'staff.manage'),
        ]);
    }

    public function show(
        Request $request,
        int $staff,
        StaffLedgerService $ledger,
        AttendanceService $attendance,
        SalaryPaymentService $salary,
    ): Response {
        $profile = $this->resolveStaff($staff)
            ->load(['user:id,name,username,email', 'contact:id,name,phone', 'salaryStructures']);
        $dateFrom = $request->filled('date_from') ? (string) $request->input('date_from') : null;
        $dateTo = $request->filled('date_to') ? (string) $request->input('date_to') : null;

        $membership = $profile->user
            ? DB::table('company_user')
                ->where('company_id', $profile->company_id)
                ->where('user_id', $profile->user_id)
                ->first()
            : null;

        $today = now();

        return Inertia::render('Staff/Show', [
            'staff' => $profile->toArray(),
            'summary' => $ledger->summary($profile),
            'statement' => $ledger->statement($profile, $dateFrom, $dateTo),
            'filters' => ['date_from' => $dateFrom, 'date_to' => $dateTo],
            // Payment-based salary: the accrual action is not offered here.
            // Payroll still uses the stored pair internally.
            'actions' => collect(StaffLedgerEntry::ACTIONS)
                ->except(['salary_earned'])
                ->map(fn (array $pair, string $key) => ['value' => $key, 'entry_type' => $pair[0], 'kind' => $pair[1]])
                ->values()
                ->all(),
            'monthlySalary' => $profile->latestSalary()?->monthly_salary,
            // Actual payments only (newest first, max 3), never obligations.
            'salaryPayments' => $salary->recentPayments($profile),
            'totalSalaryPaid' => $salary->totalPaid($profile),
            'attendanceSummary' => $attendance->monthSummary($profile, $today->format('Y-m')),
            'attendanceMonth' => $today->format('Y-m'),
            'access' => $profile->user ? [
                'id' => $profile->user->id,
                'name' => $profile->user->name,
                'username' => $profile->user->username,
                'email' => $profile->user->email,
                'role' => $membership->role ?? null,
                'status' => $membership->status ?? null,
                'capabilities_url' => "/company/employees/{$profile->user->id}/capabilities",
            ] : null,
            'canManage' => app(AuthorizationService::class)
                ->companyAllows($request->user(), app(CompanyContext::class)->requireCompany(), 'staff.manage'),
        ]);
    }

    public function storeEntry(Request $request, int $staff, StaffLedgerService $ledger): RedirectResponse
    {
        $profile = $this->resolveStaff($staff);

        $data = $request->validate([
            // New action-first form. Legacy type/kind is still accepted for
            // internal callers and existing integrations.
            'action' => ['nullable', Rule::in(array_keys(StaffLedgerEntry::ACTIONS))],
            'entry_type' => ['required_without:action', Rule::in(StaffLedgerEntry::ENTRY_TYPES)],
            'kind' => ['required_without:action', Rule::in(['earned', 'paid', 'advance', 'returned'])],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'date' => ['nullable', 'date'],
            'method' => ['nullable', 'string', 'max:30'],
            'description' => ['nullable', 'string', 'max:255'],
            'reference' => ['nullable', 'string', 'max:100'],
            'reference_type' => ['nullable', 'string', 'max:40'],
            'reference_id' => ['nullable', 'integer'],
            'event_key' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        if (! empty($data['action'])) {
            [$data['entry_type'], $data['kind']] = StaffLedgerEntry::ACTIONS[$data['action']];
        }

        // An earned amount is meaningless without knowing what it was for.
        if ($data['kind'] === 'earned' && trim((string) ($data['description'] ?? '')) === '') {
            throw ValidationException::withMessages([
                'description' => 'Describe what this amount is for.',
            ]);
        }

        // Never pay salary around an approved payroll item: the item would
        // keep showing unpaid while the ledger recorded the cash.
        if ($data['entry_type'] === 'salary' && $data['kind'] === 'paid') {
            $this->assertNoOpenPayrollItem($profile);
        }

        $ledger->record($profile, $data, $request->user());

        return back()->with('success', 'Staff ledger entry recorded.');
    }

    public function paySalary(Request $request, int $staff, SalaryPaymentService $salary): RedirectResponse
    {
        $profile = $this->resolveStaff($staff);
        $this->assertNoOpenPayrollItem($profile);

        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'date' => ['nullable', 'date'],
            'method' => ['nullable', 'string', 'max:30'],
            'description' => ['nullable', 'string', 'max:255'],
            'event_key' => ['nullable', 'string', 'max:100'],
        ]);

        $salary->pay($profile, $data, $request->user());

        return back()->with('success', 'Salary paid. Expense, staff ledger and cash updated once.');
    }

    public function reverseEntry(
        Request $request,
        int $staff,
        int $entry,
        SalaryPaymentService $salary,
    ): RedirectResponse {
        $profile = $this->resolveStaff($staff);

        $ledgerEntry = StaffLedgerEntry::forCompany((int) $profile->company_id)->findOrFail($entry);

        // An entry id from another staff profile must not be usable.
        abort_unless((int) $ledgerEntry->staff_profile_id === (int) $profile->id, 404);

        $reason = $request->validate(['reason' => ['nullable', 'string', 'max:255']])['reason'] ?? null;
        $salary->reverse($ledgerEntry, $request->user(), $reason);

        return back()->with('success', 'Staff ledger entry reversed.');
    }

    public function store(
        StaffProfileRequest $request,
        StaffService $staff,
        PayrollService $payroll,
        UserProvisioningService $provisioning,
    ): RedirectResponse {
        $company = app(CompanyContext::class)->requireCompany();
        $data = $request->validated();
        $credentials = null;

        DB::transaction(function () use ($request, $company, $staff, $payroll, $provisioning, &$data, &$credentials) {
            $data['user_id'] = $this->resolveLogin($request, $company, $data, $provisioning, $credentials);
            $profile = $staff->create($data, $request->user());

            if (! empty($data['monthly_salary']) && (float) $data['monthly_salary'] > 0) {
                $payroll->setSalary(
                    $profile,
                    (float) $data['monthly_salary'],
                    $data['joined_on'] ?? now()->toDateString(),
                    $request->user(),
                );
            }
        });

        return back()->with('success', 'Staff member added.')
            ->with('initial_credentials', $credentials);
    }

    public function update(
        StaffProfileRequest $request,
        int $staff,
        StaffService $service,
        PayrollService $payroll,
        UserProvisioningService $provisioning,
    ): RedirectResponse {
        $company = app(CompanyContext::class)->requireCompany();
        $profile = $this->resolveStaff($staff);
        $data = $request->validated();
        $credentials = null;

        DB::transaction(function () use ($request, $company, $service, $payroll, $provisioning, $profile, &$data, &$credentials) {
            if ($profile->user_id === null && ! empty($data['create_login'])) {
                $data['user_id'] = $this->resolveLogin($request, $company, $data, $provisioning, $credentials);
            } else {
                // An edit never silently unlinks or re-points an existing login.
                unset($data['user_id']);
            }

            $updated = $service->update($profile, $data);

            if (! empty($data['monthly_salary']) && (float) $data['monthly_salary'] > 0) {
                $payroll->setSalary($updated, (float) $data['monthly_salary'], now()->toDateString(), $request->user());
            }
        });

        return back()->with('success', 'Staff member updated.')
            ->with('initial_credentials', $credentials);
    }

    /**
     * Resolve the optional login account. Returns the user id to link, or null.
     */
    private function resolveLogin(
        Request $request,
        Company $company,
        array $data,
        UserProvisioningService $provisioning,
        ?array &$credentials,
    ): ?int {
        if (empty($data['create_login'])) {
            return null;
        }

        if (($data['login_mode'] ?? 'link') === 'link') {
            return isset($data['user_id']) ? (int) $data['user_id'] : null;
        }

        $result = $provisioning->provisionCompanyEmployee($request->user(), $company, [
            'name' => ($data['display_name'] ?? '') ?: $data['new_account']['email'],
            'email' => $data['new_account']['email'],
            'username' => $data['new_account']['username'] ?? null,
            'role' => $data['new_account']['role'] ?? CompanyRole::Salesman->value,
        ]);

        $credentials = [
            'name' => $result['user']->name,
            'email' => $result['user']->email,
            'username' => $result['user']->username,
            'password' => $result['password'],
        ];

        return $result['user']->id;
    }

    public function destroy(int $staff, StaffService $service): RedirectResponse
    {
        $service->delete($this->resolveStaff($staff));

        return back()->with('success', 'Staff member removed.');
    }

    /**
     * Resolve under the active company instead of implicit route binding:
     * binding runs before the company context middleware, so a company-scoped
     * model cannot rely on it.
     */
    private function resolveStaff(int $id): StaffProfile
    {
        $company = app(CompanyContext::class)->requireCompany();

        return StaffProfile::forCompany((int) $company->id)->findOrFail($id);
    }

    /** One salary must not be paid both through payroll and directly. */
    private function assertNoOpenPayrollItem(StaffProfile $profile): void
    {
        $hasOpenPayrollItem = \App\Models\PayrollItem::query()
            ->where('staff_profile_id', $profile->id)
            ->where('status', '!=', 'paid')
            ->whereHas('run', fn ($q) => $q->where('company_id', $profile->company_id)->where('status', 'approved'))
            ->exists();

        if ($hasOpenPayrollItem) {
            throw ValidationException::withMessages([
                'amount' => 'This salary belongs to an approved payroll run. Pay it from the payroll run detail so the item and the ledger stay consistent.',
            ]);
        }
    }
}
