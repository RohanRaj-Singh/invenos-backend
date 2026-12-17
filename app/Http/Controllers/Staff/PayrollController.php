<?php

namespace App\Http\Controllers\Staff;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\CompanyContext;
use App\Domains\Staff\Services\PayrollService;
use App\Http\Controllers\Controller;
use App\Models\PayrollRun;
use App\Models\StaffProfile;
use App\Models\StaffSalaryStructure;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PayrollController extends Controller
{
    public function index(Request $request, PayrollService $payroll): Response
    {
        $company = app(CompanyContext::class)->requireCompany();

        return Inertia::render('Staff/Payroll', [
            'runs' => PayrollRun::forCompany($company->id)
                ->withCount('items')
                ->orderByDesc('period_start')
                ->take(24)
                ->get()
                ->toArray(),
            'salaries' => StaffSalaryStructure::forCompany($company->id)
                ->with('staff:id,display_name')
                ->orderBy('staff_profile_id')
                ->get()
                ->toArray(),
            'staffOptions' => StaffProfile::forCompany($company->id)
                ->where('status', 'active')
                ->orderBy('display_name')
                ->get(['id', 'display_name', 'category'])
                ->toArray(),
            'canManage' => app(AuthorizationService::class)
                ->companyAllows($request->user(), $company, 'staff.manage'),
        ]);
    }

    public function storeSalary(Request $request, PayrollService $payroll): RedirectResponse
    {
        $data = $request->validate([
            'staff_profile_id' => ['required', 'integer'],
            'monthly_salary' => ['required', 'numeric', 'min:0'],
            'effective_from' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $company = app(CompanyContext::class)->requireCompany();
        $staff = StaffProfile::forCompany($company->id)->findOrFail((int) $data['staff_profile_id']);

        $payroll->setSalary(
            $staff,
            (float) $data['monthly_salary'],
            $data['effective_from'],
            $request->user(),
            $data['notes'] ?? null,
        );

        return back()->with('success', 'Salary configuration saved.');
    }

    public function storeRun(Request $request, PayrollService $payroll): RedirectResponse
    {
        $data = $request->validate([
            'period_start' => ['required', 'date'],
            'period_end' => ['required', 'date', 'after_or_equal:period_start'],
        ]);

        $payroll->createRun(
            app(CompanyContext::class)->requireCompany(),
            $data['period_start'],
            $data['period_end'],
            $request->user(),
        );

        return back()->with('success', 'Payroll run created as a draft.');
    }

    public function showRun(Request $request, int $run): Response
    {
        $company = app(CompanyContext::class)->requireCompany();
        $model = PayrollRun::forCompany($company->id)
            ->with(['items.staff:id,display_name'])
            ->findOrFail($run);

        return Inertia::render('Staff/PayrollRun', [
            'run' => $model->toArray(),
            'canManage' => app(AuthorizationService::class)
                ->companyAllows($request->user(), $company, 'staff.manage'),
        ]);
    }

    public function payItem(Request $request, int $run, int $item, PayrollService $payroll): RedirectResponse
    {
        $company = app(CompanyContext::class)->requireCompany();
        $model = PayrollRun::forCompany($company->id)->findOrFail($run);
        $payrollItem = $model->items()->findOrFail($item);

        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'method' => ['required', 'string', 'max:30'],
        ]);

        $payroll->payItem($payrollItem, (float) $data['amount'], $data['method'], $request->user());

        return back()->with('success', 'Salary payment recorded.');
    }

    public function approveRun(Request $request, int $run, PayrollService $payroll): RedirectResponse
    {
        $payroll->approveRun($this->run($run), $request->user());

        return back()->with('success', 'Payroll approved and salary obligations posted.');
    }

    public function payRun(Request $request, int $run, PayrollService $payroll): RedirectResponse
    {
        $data = $request->validate(['method' => ['required', 'string', 'max:30']]);
        $payroll->payRun($this->run($run), $data['method'], $request->user());

        return back()->with('success', 'Payroll paid and cash recorded.');
    }

    private function run(int $id): PayrollRun
    {
        $company = app(CompanyContext::class)->requireCompany();

        return PayrollRun::forCompany($company->id)->findOrFail($id);
    }
}
