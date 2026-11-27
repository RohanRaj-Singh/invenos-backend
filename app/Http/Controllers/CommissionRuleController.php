<?php

namespace App\Http\Controllers;

use App\Domains\Commission\Services\CommissionService;
use App\Domains\Company\CompanyContext;
use App\Models\CommissionRule;
use App\Models\Company;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CommissionRuleController extends Controller
{
    public function __construct(private readonly CommissionService $commissions) {}

    public function index(CompanyContext $context): Response
    {
        $company = $context->requireCompany();

        $employees = $company->users()
            ->wherePivot('status', 'active')
            ->orderBy('name')
            ->get()
            ->map(fn ($user) => [
                'id' => $user->id,
                'name' => $user->name,
                'role' => $user->pivot->role,
            ])
            ->values();

        $rules = CommissionRule::forCompany($company->id)
            ->with('user:id,name')
            ->orderByDesc('starts_on')
            ->get()
            ->map(fn (CommissionRule $rule) => [
                'id' => $rule->id,
                'user_id' => $rule->user_id,
                'employee' => $rule->user?->name,
                'rate_type' => $rule->rate_type,
                'rate' => (float) $rule->rate,
                'starts_on' => $rule->starts_on?->format('Y-m-d'),
                'ends_on' => $rule->ends_on?->format('Y-m-d'),
                'is_active' => $rule->is_active,
            ])
            ->values();

        return Inertia::render('Company/CommissionRules', [
            'company' => $company->only(['id', 'name', 'code']),
            'employees' => $employees,
            'rules' => $rules,
        ]);
    }

    public function store(Request $request, CompanyContext $context): RedirectResponse
    {
        $company = $context->requireCompany();

        $data = $request->validate([
            'user_id' => ['required', 'integer', Rule::exists('company_user', 'user_id')->where('company_id', $company->id)->where('status', 'active')],
            'rate_type' => ['required', Rule::in(['percentage', 'fixed'])],
            'rate' => ['required', 'numeric', 'min:0'],
            'starts_on' => ['required', 'date'],
            'ends_on' => ['nullable', 'date', 'after_or_equal:starts_on'],
        ]);

        if ($data['rate_type'] === 'percentage' && (float) $data['rate'] > 100) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'rate' => 'A percentage commission rate cannot exceed 100.',
            ]);
        }

        $this->commissions->createRule($company, $data, $request->user());

        return back()->with('success', 'Commission rule created.');
    }

    public function end(Request $request, int $rule, CompanyContext $context): RedirectResponse
    {
        $company = $context->requireCompany();
        $model = CommissionRule::forCompany($company->id)->findOrFail($rule);

        $this->commissions->endRule($model);

        return back()->with('success', 'Commission rule ended.');
    }
}
