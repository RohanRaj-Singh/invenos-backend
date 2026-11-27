<?php

namespace App\Http\Controllers;

use App\Domains\Commission\Services\CommissionService;
use App\Domains\Company\CompanyContext;
use App\Models\CommissionCalculation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CommissionController extends Controller
{
    public function __construct(private readonly CommissionService $commissions) {}

    public function index(CompanyContext $context): Response
    {
        $company = $context->requireCompany();
        $userId = request('user_id') ? (int) request('user_id') : null;
        $status = request('status');
        $dateFrom = request('date_from');
        $dateTo = request('date_to');

        $models = $this->commissions->history($company, $userId, $status, $dateFrom, $dateTo);
        $liveFrom = $dateFrom ?: now()->startOfMonth()->format('Y-m-d');
        $liveTo = $dateTo ?: now()->endOfMonth()->format('Y-m-d');
        $live = $this->commissions->liveOverview($company, $userId, $liveFrom, $liveTo);
        $formal = CommissionCalculation::forCompany($company->id)
            ->whereDate('period_start', '<=', $liveTo)
            ->whereDate('period_end', '>=', $liveFrom)
            ->when($userId !== null, fn ($query) => $query->where('user_id', $userId))
            ->with('adjustments')
            ->get()
            ->groupBy('user_id');

        $live['employees'] = collect($live['employees'])->map(function (array $row) use ($formal) {
            $calculations = $formal->get($row['user_id'], collect());
            $net = fn (CommissionCalculation $calculation) => (float) $calculation->total_commission + (float) $calculation->adjustments->sum('amount');
            $approved = $calculations->whereIn('status', ['approved', 'paid'])->sum($net);
            $paid = $calculations->where('status', 'paid')
                ->sum(fn (CommissionCalculation $calculation) => (float) ($calculation->paid_amount ?? $calculation->total_commission));

            return [
                ...$row,
                'approved' => round((float) $approved, 2),
                'paid' => round((float) $paid, 2),
                'outstanding' => round((float) $approved - (float) $paid, 2),
            ];
        })->values()->all();

        $calculations = $models
            ->map(fn (CommissionCalculation $calculation) => [
                'id' => $calculation->id,
                'employee' => $calculation->user?->name,
                'user_id' => $calculation->user_id,
                'period_start' => $calculation->period_start?->format('Y-m-d'),
                'period_end' => $calculation->period_end?->format('Y-m-d'),
                'total_base' => (float) $calculation->total_base,
                'total_commission' => (float) $calculation->total_commission,
                'adjustments' => (float) $calculation->adjustments->sum('amount'),
                'net_commission' => round((float) $calculation->total_commission + (float) $calculation->adjustments->sum('amount'), 2),
                'paid_amount' => $calculation->paid_amount === null ? null : (float) $calculation->paid_amount,
                'status' => $calculation->status,
                'calculated_at' => $calculation->calculated_at,
                'paid_at' => $calculation->paid_at,
            ])
            ->values();

        $net = fn (CommissionCalculation $calculation) => (float) $calculation->total_commission + (float) $calculation->adjustments->sum('amount');

        $earned = $models->where('status', '!=', 'void')->sum($net);
        $draft = $models->where('status', 'draft')->sum($net);
        $approved = $models->whereIn('status', ['approved', 'paid'])->sum($net);
        $paid = $models->where('status', 'paid')
            ->sum(fn (CommissionCalculation $calculation) => (float) ($calculation->paid_amount ?? $calculation->total_commission));
        $pendingAdjustments = $models->flatMap(fn (CommissionCalculation $calculation) => $calculation->adjustments)
            ->whereNull('settled_at')
            ->sum(fn ($adjustment) => $adjustment->remainingAmount());

        return Inertia::render('Company/Commissions/History', [
            'company' => $company->only(['id', 'name', 'code']),
            'calculations' => $calculations,
            'employees' => $this->employees($company),
            'live' => $live,
            'live_range' => ['from' => $liveFrom, 'to' => $liveTo],
            'summary' => [
                'live' => $live['total_commission'],
                'earned' => round((float) $earned, 2),
                'draft' => round((float) $draft, 2),
                'approved' => round((float) $approved, 2),
                'paid' => round((float) $paid, 2),
                'outstanding' => round((float) $approved - (float) $paid, 2),
                'pending_adjustments' => round((float) $pendingAdjustments, 2),
            ],
            'filters' => [
                'user_id' => $userId,
                'status' => $status,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
            ],
        ]);
    }

    public function mine(CompanyContext $context): Response
    {
        $company = $context->requireCompany();
        $userId = (int) request()->user()->id;

        $calculations = CommissionCalculation::forCompany($company->id)
            ->where('user_id', $userId)
            ->orderByDesc('period_start')
            ->orderByDesc('id')
            ->get()
            ->map(fn (CommissionCalculation $calc) => [
                'id' => $calc->id,
                'period_start' => $calc->period_start?->format('Y-m-d'),
                'period_end' => $calc->period_end?->format('Y-m-d'),
                'total_commission' => (float) $calc->total_commission,
                'status' => $calc->status,
                'paid_at' => $calc->paid_at,
            ])
            ->values();

        return Inertia::render('Company/Commissions/Mine', [
            'company' => $company->only(['id', 'name', 'code']),
            'calculations' => $calculations,
        ]);
    }

    public function calculator(CompanyContext $context): Response
    {
        $company = $context->requireCompany();

        $rules = \App\Models\CommissionRule::forCompany($company->id)
            ->with('user:id,name')
            ->orderByDesc('starts_on')
            ->get()
            ->map(fn (\App\Models\CommissionRule $rule) => [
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

        $settings = app(\App\Domains\Settings\Services\CompanySettingService::class)->get($company)['commission'] ?? [];

        return Inertia::render('Company/Commissions/Calculator', [
            'company' => $company->only(['id', 'name', 'code']),
            'employees' => $this->employees($company),
            'rules' => $rules,
            'commission_enabled' => ($settings['enabled'] ?? true) !== false,
        ]);
    }

    public function preview(Request $request, CompanyContext $context): JsonResponse
    {
        $company = $context->requireCompany();
        $data = $this->validatePeriod($request, $company->id);

        return response()->json(
            $this->commissions->preview($company, (int) $data['user_id'], $data['start'], $data['end']),
        );
    }

    public function store(Request $request, CompanyContext $context): RedirectResponse
    {
        $company = $context->requireCompany();
        $data = $this->validatePeriod($request, $company->id);
        $supersedesId = $request->integer('supersedes_id') ?: null;

        $calculation = $this->commissions->save($company, (int) $data['user_id'], $data['start'], $data['end'], $request->user(), $supersedesId);

        return redirect()->route('company.commissions.show', $calculation->id)
            ->with('success', 'Commission calculation saved.');
    }

    public function show(int $calculation, CompanyContext $context): Response
    {
        $company = $context->requireCompany();
        $model = CommissionCalculation::forCompany($company->id)
            ->with(['user:id,name', 'entries.sale:id,invoice_number,date,grand_total,return_total', 'adjustments'])
            ->findOrFail($calculation);

        return Inertia::render('Company/Commissions/Show', [
            'company' => $company->only(['id', 'name', 'code']),
            'calculation' => [
                'id' => $model->id,
                'employee' => $model->user?->name,
                'period_start' => $model->period_start?->format('Y-m-d'),
                'period_end' => $model->period_end?->format('Y-m-d'),
                'status' => $model->status,
                'total_base' => (float) $model->total_base,
                'total_commission' => (float) $model->total_commission,
                'net_commission' => round((float) $model->total_commission + (float) $model->adjustments->sum('amount'), 2),
                'pending_adjustments' => round((float) $model->adjustments->whereNull('settled_at')
                    ->sum(fn ($adjustment) => $adjustment->remainingAmount()), 2),
                'calculated_at' => $model->calculated_at,
                'approved_at' => $model->approved_at,
                'paid_at' => $model->paid_at,
                'paid_amount' => $model->paid_amount === null ? null : (float) $model->paid_amount,
                'payment_reference' => $model->payment_reference,
                'void_reason' => $model->void_reason,
                'entries' => $model->entries->map(fn ($entry) => [
                    'id' => $entry->id,
                    'invoice_number' => $entry->sale?->invoice_number,
                    'sale_date' => $entry->sale_date?->format('Y-m-d'),
                    'rate_type' => $entry->rate_type,
                    'rate' => (float) $entry->rate,
                    'base_amount' => (float) $entry->base_amount,
                    'commission_amount' => (float) $entry->commission_amount,
                ])->values(),
                'adjustments' => $model->adjustments->map(fn ($a) => [
                    'id' => $a->id,
                    'sale_id' => $a->sale_id,
                    'amount' => (float) $a->amount,
                    'settled_amount' => (float) $a->settled_amount,
                    'remaining' => $a->remainingAmount(),
                    'reason' => $a->reason,
                    'created_at' => $a->created_at,
                    'recognized_at' => $a->recognized_at,
                    'settled_at' => $a->settled_at,
                ])->values(),
            ],
        ]);
    }

    public function approve(Request $request, int $calculation, CompanyContext $context): RedirectResponse
    {
        $model = $this->find($context, $calculation);
        $this->commissions->approve($model, $request->user());

        return back()->with('success', 'Commission approved.');
    }

    public function pay(Request $request, int $calculation, CompanyContext $context): RedirectResponse
    {
        $data = $request->validate([
            'payment_reference' => ['nullable', 'string', 'max:255'],
            'payment_method' => ['nullable', 'in:cash,card,transfer,easypaisa,jazzcash'],
        ]);
        $company = $context->requireCompany();
        $model = CommissionCalculation::forCompany($company->id)->findOrFail($calculation);

        $settings = app(\App\Domains\Settings\Services\CompanySettingService::class)->get($company)['commission'] ?? [];
        $approvalRequired = (bool) ($settings['approval_required'] ?? true);

        if ($approvalRequired && $model->status === 'draft') {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'status' => 'This calculation must be approved before it can be paid.',
            ]);
        }

        $this->commissions->markPaid($model, $request->user(), $data['payment_reference'] ?? null, $data['payment_method'] ?? 'cash');

        return back()->with('success', 'Commission marked as paid.');
    }

    public function void(Request $request, int $calculation, CompanyContext $context): RedirectResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        $model = $this->find($context, $calculation);
        $this->commissions->void($model, $request->user(), $data['reason']);

        return back()->with('success', 'Commission calculation voided.');
    }

    public function adjust(Request $request, int $calculation, CompanyContext $context): RedirectResponse
    {
        $data = $request->validate([
            'sale_id' => ['nullable', 'integer', 'exists:sales,id'],
            'amount' => ['required', 'numeric'],
            'reason' => ['required', 'string', 'max:255'],
        ]);

        $model = $this->find($context, $calculation);
        $this->commissions->adjust($model, $data['sale_id'] ?? null, (float) $data['amount'], $data['reason'], $request->user());

        return back()->with('success', 'Adjustment recorded.');
    }

    private function find(CompanyContext $context, int $id): CommissionCalculation
    {
        return CommissionCalculation::forCompany($context->requireCompany()->id)->findOrFail($id);
    }

    private function employees($company)
    {
        return $company->users()
            ->wherePivot('status', 'active')
            ->orderBy('name')
            ->get()
            ->map(fn ($user) => ['id' => $user->id, 'name' => $user->name, 'role' => $user->pivot->role])
            ->values();
    }

    private function validatePeriod(Request $request, int $companyId): array
    {
        return $request->validate([
            'user_id' => ['required', 'integer', Rule::exists('company_user', 'user_id')->where('company_id', $companyId)->where('status', 'active')],
            'start' => ['required', 'date'],
            'end' => ['required', 'date', 'after_or_equal:start'],
        ]);
    }
}
