<?php

namespace App\Domains\Commission\Services;

use App\Models\CommissionAdjustment;
use App\Models\CommissionCalculation;
use App\Models\CommissionEntry;
use App\Models\CommissionRule;
use App\Models\Company;
use App\Models\Sale;
use App\Models\User;
use App\Domains\Ledger\CashLedgerService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The commission domain. All arithmetic and lifecycle transitions live here so
 * calculations are reproducible and cannot be influenced by the browser.
 */
class CommissionService
{
    /**
     * @return array<int, array<string, mixed>>
     */
    public function rulesFor(Company $company, int $userId): array
    {
        return CommissionRule::forCompany($company->id)
            ->where('user_id', $userId)
            ->orderByDesc('starts_on')
            ->get()
            ->map(fn (CommissionRule $rule) => [
                'id' => $rule->id,
                'user_id' => $rule->user_id,
                'rate_type' => $rule->rate_type,
                'rate' => $rule->rate,
                'basis' => $rule->basis,
                'starts_on' => $rule->starts_on?->format('Y-m-d'),
                'ends_on' => $rule->ends_on?->format('Y-m-d'),
                'is_active' => $rule->is_active,
            ])
            ->all();
    }

    public function createRule(Company $company, array $data, User $actor): CommissionRule
    {
        $startsOn = $data['starts_on'];
        $endsOn = $data['ends_on'] ?? null;

        if ($endsOn !== null && $endsOn < $startsOn) {
            throw ValidationException::withMessages(['ends_on' => 'The end date must be on or after the start date.']);
        }

        if ((float) $data['rate'] < 0) {
            throw ValidationException::withMessages(['rate' => 'Commission rate cannot be negative.']);
        }

        if ($data['rate_type'] === 'percentage' && (float) $data['rate'] > 100) {
            throw ValidationException::withMessages(['rate' => 'A percentage commission rate cannot exceed 100.']);
        }

        $this->assertNoOverlap($company, (int) $data['user_id'], $startsOn, $endsOn);

        return CommissionRule::create([
            'company_id' => $company->id,
            'user_id' => $data['user_id'],
            'rate_type' => $data['rate_type'],
            'rate' => $data['rate'],
            'basis' => 'sale_total',
            'starts_on' => $startsOn,
            'ends_on' => $endsOn,
            'is_active' => $data['is_active'] ?? true,
            'created_by' => $actor->id,
        ]);
    }

    public function endRule(CommissionRule $rule): void
    {
        // A rule that has not started yet is simply deactivated; otherwise it is
        // closed the day before today so history stays intact.
        if ($rule->starts_on !== null && $rule->starts_on->isFuture()) {
            $rule->forceFill(['is_active' => false])->save();

            return;
        }

        if ($rule->ends_on === null || $rule->ends_on->isFuture()) {
            $rule->forceFill(['ends_on' => now()->subDay()->toDateString()])->save();
        }
    }

    private function assertNoOverlap(Company $company, int $userId, string $startsOn, ?string $endsOn): void
    {
        $query = CommissionRule::forCompany($company->id)
            ->where('user_id', $userId)
            ->where('is_active', true)
            ->where(function ($q) use ($startsOn, $endsOn) {
                // Existing rule overlaps if it starts before ours ends (or ours never ends)
                // and ends after ours starts.
                $q->where(function ($inner) use ($startsOn) {
                    $inner->whereNull('ends_on')->orWhere('ends_on', '>=', $startsOn);
                });

                if ($endsOn !== null) {
                    $q->where('starts_on', '<=', $endsOn);
                }
            });

        if ($query->exists()) {
            throw ValidationException::withMessages([
                'starts_on' => 'This period overlaps an existing commission rule for this employee.',
            ]);
        }
    }

    /**
     * Resolve the rule in force for a specific sale date.
     */
    public function ruleOn(Company $company, int $userId, string $date): ?CommissionRule
    {
        return CommissionRule::forCompany($company->id)
            ->where('user_id', $userId)
            ->where('is_active', true)
            ->where('starts_on', '<=', $date)
            ->where(function ($q) use ($date) {
                $q->whereNull('ends_on')->orWhere('ends_on', '>=', $date);
            })
            ->orderByDesc('starts_on')
            ->first();
    }

    /**
     * Preview commission for an employee and period. Read-only.
     *
     * @return array{rows: array<int, array<string, mixed>>, total_base: float, total_commission: float, excluded: int}
     */
    public function preview(Company $company, int $userId, string $start, string $end, bool $includeAllocated = false): array
    {
        $rows = [];
        $totalBase = 0.0;
        $totalCommission = 0.0;
        $excluded = 0;

        $allocated = $includeAllocated ? [] : $this->allocatedSaleIds($company->id, $userId, $start, $end);
        $commissionSettings = app(\App\Domains\Settings\Services\CompanySettingService::class)->get($company)['commission'] ?? [];
        $disabled = ($commissionSettings['enabled'] ?? true) === false;

        $sales = Sale::forCompany($company->id)
            ->where('salesman_id', $userId)
            ->whereDate('date', '>=', $start)
            ->whereDate('date', '<=', $end)
            ->where('invoice_number', 'not like', 'RET-%')
            ->orderBy('date')
            ->orderBy('id')
            ->get();

        foreach ($sales as $sale) {
            $base = round(max(0, (float) $sale->grand_total - (float) $sale->return_total), 2);
            $date = $sale->date?->format('Y-m-d') ?? (string) $sale->date;
            $rule = $this->ruleOn($company, $userId, $date);

            $reason = null;

            if ($disabled) {
                $reason = 'Commission is disabled for this company.';
            } elseif ($base <= 0) {
                $reason = 'No net value after returns.';
            } elseif ($rule === null) {
                $reason = 'No commission rule applies to this date.';
            } elseif (in_array((int) $sale->id, $allocated, true)) {
                $reason = 'Already allocated to another calculation.';
            }

            if ($reason !== null) {
                $excluded++;
                $rows[] = $this->row($sale, $base, $rule, 0.0, false, $reason);

                continue;
            }

            $commission = $this->amountFor($rule, $base);
            $totalBase += $base;
            $totalCommission += $commission;
            $rows[] = $this->row($sale, $base, $rule, $commission, true, null);
        }

        return [
            'rows' => $rows,
            'total_base' => round($totalBase, 2),
            'total_commission' => round($totalCommission, 2),
            'excluded' => $excluded,
        ];
    }

    private function amountFor(CommissionRule $rule, float $base): float
    {
        return $rule->rate_type === 'percentage'
            ? round($base * ((float) $rule->rate / 100), 2)
            : round((float) $rule->rate, 2);
    }

    /**
     * @return array<string, mixed>
     */
    private function row(Sale $sale, float $base, ?CommissionRule $rule, float $commission, bool $eligible, ?string $reason): array
    {
        return [
            'sale_id' => $sale->id,
            'invoice_number' => $sale->invoice_number,
            'date' => $sale->date?->format('Y-m-d') ?? (string) $sale->date,
            'gross' => (float) $sale->grand_total,
            'returns' => (float) $sale->return_total,
            'base' => $base,
            'rule_id' => $rule?->id,
            'rate_type' => $rule?->rate_type,
            'rate' => $rule ? (float) $rule->rate : null,
            'rule_starts_on' => $rule?->starts_on?->format('Y-m-d'),
            'rule_ends_on' => $rule?->ends_on?->format('Y-m-d'),
            'commission' => $commission,
            'eligible' => $eligible,
            'reason' => $reason,
        ];
    }

    /**
     * Persist a reproducible calculation snapshot. Never marks it paid.
     */
    public function save(Company $company, int $userId, string $start, string $end, User $actor, ?int $supersedesId = null): CommissionCalculation
    {
        $approvalRequired = (app(\App\Domains\Settings\Services\CompanySettingService::class)->get($company)['commission']['approval_required'] ?? true) !== false;

        return DB::transaction(function () use ($company, $userId, $start, $end, $actor, $approvalRequired, $supersedesId) {
            $supersedes = null;

            if ($supersedesId !== null) {
                $supersedes = CommissionCalculation::forCompany($company->id)
                    ->where('user_id', $userId)
                    ->whereDate('period_start', $start)
                    ->whereDate('period_end', $end)
                    ->lockForUpdate()
                    ->findOrFail($supersedesId);

                if ($supersedes->status !== 'draft') {
                    throw ValidationException::withMessages([
                        'supersedes_id' => 'Only a draft calculation can be superseded. Use an adjustment for approved or paid records.',
                    ]);
                }
            }

            $existing = CommissionCalculation::forCompany($company->id)
                ->where('user_id', $userId)
                ->whereDate('period_start', $start)
                ->whereDate('period_end', $end)
                ->where('status', '!=', 'void')
                ->lockForUpdate()
                ->first();

            if ($existing && $existing->id !== $supersedes?->id) {
                throw ValidationException::withMessages([
                    'period' => 'A calculation already exists for this employee and period. Void or supersede it explicitly.',
                ]);
            }

            if ($supersedes) {
                $supersedes->forceFill(['status' => 'void'])->save();
            }

            $preview = $this->preview($company, $userId, $start, $end);
            $eligible = array_values(array_filter($preview['rows'], fn ($row) => $row['eligible']));

            if ($eligible === []) {
                throw ValidationException::withMessages([
                    'period' => 'No eligible sales for this employee in the selected period.',
                ]);
            }

            $calculation = CommissionCalculation::create([
                'company_id' => $company->id,
                'user_id' => $userId,
                'period_start' => $start,
                'period_end' => $end,
                'status' => $approvalRequired ? 'draft' : 'approved',
                'approved_at' => $approvalRequired ? null : now(),
                'approved_by' => $approvalRequired ? null : $actor->id,
                'total_base' => $preview['total_base'],
                'total_commission' => $preview['total_commission'],
                'calculated_at' => now(),
                'supersedes_id' => $supersedes?->id,
                'created_by' => $actor->id,
            ]);

            foreach ($eligible as $row) {
                CommissionEntry::create([
                    'calculation_id' => $calculation->id,
                    'sale_id' => $row['sale_id'],
                    'sale_date' => $row['date'],
                    'rule_id' => $row['rule_id'],
                    'rate_type' => $row['rate_type'] ?? 'percentage',
                    'rate' => $row['rate'] ?? 0,
                    'base_amount' => $row['base'],
                    'commission_amount' => $row['commission'],
                    'entry_type' => 'sale',
                ]);
            }

            return $calculation->fresh()->load('entries', 'user');
        });
    }

    public function approve(CommissionCalculation $calculation, User $actor): CommissionCalculation
    {
        if ($calculation->status !== 'draft') {
            throw ValidationException::withMessages(['status' => 'Only draft calculations can be approved.']);
        }

        $calculation->forceFill(['status' => 'approved', 'approved_at' => now(), 'approved_by' => $actor->id])->save();
        $calculation->adjustments()->whereNull('recognized_at')->update(['recognized_at' => now()]);

        return $calculation;
    }

    public function markPaid(CommissionCalculation $calculation, User $actor, ?string $reference = null, string $method = 'cash'): CommissionCalculation
    {
        return DB::transaction(function () use ($calculation, $actor, $reference, $method) {
            $calc = CommissionCalculation::forCompany($calculation->company_id)
                ->lockForUpdate()
                ->findOrFail($calculation->id);

            if ($calc->status === 'paid') {
                throw ValidationException::withMessages(['status' => 'This calculation is already paid.']);
            }

            if ($calc->status === 'void') {
                throw ValidationException::withMessages(['status' => 'A void calculation cannot be paid.']);
            }

            if ($calc->status === 'draft') {
                throw ValidationException::withMessages(['status' => 'This calculation must be approved before it can be paid.']);
            }

            // Adjustments from this and earlier paid calculations for the same
            // employee are settled together. Partial negative carry is applied
            // only as far as this calculation's gross commission allows.
            $adjustments = CommissionAdjustment::query()
                ->join('commission_calculations as c', 'c.id', '=', 'commission_adjustments.calculation_id')
                ->where('c.company_id', $calc->company_id)
                ->where('c.user_id', $calc->user_id)
                ->where(function ($query) use ($calc) {
                    $query->where('c.id', $calc->id)->orWhere('c.status', 'paid');
                })
                ->where(function ($query) {
                    $query->whereNull('commission_adjustments.settled_at')
                        ->orWhereRaw('COALESCE(commission_adjustments.settled_amount, 0) <> commission_adjustments.amount');
                })
                ->select('commission_adjustments.*')
                ->orderBy('commission_adjustments.id')
                ->lockForUpdate()
                ->get();

            $remaining = fn (CommissionAdjustment $adjustment) => round(
                (float) $adjustment->amount - (float) ($adjustment->settled_amount ?? 0),
                2,
            );

            $net = round((float) $calc->total_commission + $adjustments->sum($remaining), 2);
            $payout = max(0, $net);
            $applications = [];

            if ($net >= 0) {
                foreach ($adjustments as $adjustment) {
                    $applications[$adjustment->id] = $remaining($adjustment);
                }
            } else {
                // Apply negative carry only up to the earned gross. A positive
                // adjustment stays pending rather than being consumed by a zero payout.
                $offset = (float) $calc->total_commission;

                foreach ($adjustments as $adjustment) {
                    $amount = $remaining($adjustment);

                    if ($amount >= 0 || $offset <= 0) {
                        continue;
                    }

                    $applied = -min(abs($amount), $offset);
                    $applications[$adjustment->id] = $applied;
                    $offset -= abs($applied);
                }
            }

            if ($payout > 0) {
                // One idempotent outgoing cash transaction per calculation.
                app(CashLedgerService::class)->record([
                    'company_id' => $calc->company_id,
                    'contact_id' => null,
                    'direction' => 'out',
                    'type' => 'payout',
                    'date' => now()->toDateString(),
                    'amount' => $payout,
                    'method' => $method,
                    'reference' => $reference ?: 'COMM-' . $calc->id,
                    'description' => 'Commission payout for ' . ($calc->user?->name ?? 'employee'),
                    'source_type' => 'commission',
                    'source_id' => $calc->id,
                    'event_key' => 'commission-payout:' . $calc->id,
                    'created_by' => $actor->username,
                    'collected_by_id' => $actor->id,
                ]);
            }

            foreach ($adjustments as $adjustment) {
                $applied = $applications[$adjustment->id] ?? 0.0;

                if (abs($applied) < 0.01) {
                    continue;
                }

                $settled = round((float) ($adjustment->settled_amount ?? 0) + $applied, 2);
                $isFullySettled = abs((float) $adjustment->amount - $settled) < 0.01;

                $adjustment->forceFill([
                    'settled_amount' => $settled,
                    'settled_at' => $isFullySettled ? now() : null,
                    'settled_by' => $actor->id,
                    'settled_with_calculation_id' => $calc->id,
                ])->save();
            }

            $calc->forceFill([
                'status' => 'paid',
                'paid_at' => now(),
                'paid_by' => $actor->id,
                'paid_amount' => $payout,
                'payment_reference' => $reference,
            ])->save();

            return $calc;
        });
    }

    public function void(CommissionCalculation $calculation, User $actor, ?string $reason = null): CommissionCalculation
    {
        $status = CommissionCalculation::forCompany($calculation->company_id)
            ->whereKey($calculation->id)
            ->value('status');

        if ($status === 'paid') {
            throw ValidationException::withMessages(['status' => 'Paid calculations cannot be voided. Record an adjustment instead.']);
        }

        $calculation->forceFill(['status' => 'void', 'void_reason' => $reason])->save();

        return $calculation;
    }

    /**
     * Record a signed adjustment (returns, cancellations, corrections). Paid
     * calculations are never rewritten; the adjustment is applied later.
     */
    public function adjust(CommissionCalculation $calculation, ?int $saleId, float $amount, string $reason, User $actor): CommissionAdjustment
    {
        $status = CommissionCalculation::forCompany($calculation->company_id)
            ->whereKey($calculation->id)
            ->value('status');

        if ($status === 'void') {
            throw ValidationException::withMessages(['status' => 'A void calculation cannot be adjusted.']);
        }

        if ($amount === 0.0) {
            throw ValidationException::withMessages(['amount' => 'Adjustment amount cannot be zero.']);
        }

        if ($saleId !== null) {
            $inCompany = Sale::forCompany($calculation->company_id)->whereKey($saleId)->exists();

            if (! $inCompany) {
                throw ValidationException::withMessages(['sale_id' => 'The sale does not belong to this company.']);
            }

            $exists = CommissionAdjustment::where('calculation_id', $calculation->id)
                ->where('sale_id', $saleId)
                ->where('reason', $reason)
                ->exists();

            if ($exists) {
                throw ValidationException::withMessages(['sale_id' => 'This adjustment already exists.']);
            }
        }

        return CommissionAdjustment::create([
            'calculation_id' => $calculation->id,
            'sale_id' => $saleId,
            'amount' => $amount,
            'reason' => $reason,
            'source_reference' => null,
            'recognized_at' => in_array($status, ['approved', 'paid'], true) ? now() : null,
            'created_by' => $actor->id,
        ]);
    }

    /**
     * Keep finalized commission aligned with later returns or sale cancellation.
     * Creates one auditable delta per source event and calculation.
     */
    public function syncSaleCommission(Sale $sale, string $sourceReference, bool $cancelled = false): void
    {
        $entries = CommissionEntry::query()
            ->join('commission_calculations as c', 'c.id', '=', 'commission_entries.calculation_id')
            ->where('c.company_id', $sale->company_id)
            ->where('c.status', '!=', 'void')
            ->where('commission_entries.sale_id', $sale->id)
            ->select('commission_entries.*', 'c.status as calculation_status')
            ->get();

        foreach ($entries as $entry) {
            if (CommissionAdjustment::where('calculation_id', $entry->calculation_id)
                ->where('source_reference', $sourceReference)
                ->exists()) {
                continue;
            }

            $base = max(0, (float) $sale->grand_total - (float) $sale->return_total);

            $target = $cancelled || $base <= 0
                ? 0.0
                : ($entry->rate_type === 'percentage'
                    ? round($base * ((float) $entry->rate / 100), 2)
                    : round((float) $entry->rate, 2));

            $alreadyAdjusted = (float) CommissionAdjustment::where('calculation_id', $entry->calculation_id)
                ->where('sale_id', $sale->id)
                ->sum('amount');

            $delta = round($target - ((float) $entry->commission_amount + $alreadyAdjusted), 2);

            if (abs($delta) < 0.01) {
                continue;
            }

            CommissionAdjustment::create([
                'calculation_id' => $entry->calculation_id,
                'sale_id' => $sale->id,
                'amount' => $delta,
                'reason' => $cancelled
                    ? 'Sale cancelled: ' . $sale->invoice_number
                    : 'Return correction: ' . $sale->invoice_number,
                'source_reference' => $sourceReference,
                'recognized_at' => in_array($entry->calculation_status, ['approved', 'paid'], true) ? now() : null,
                'created_by' => auth()->id(),
            ]);
        }
    }

    /**
     * Read-only live commission for the selected period. Includes sales already
     * finalized in a calculation; it never writes records.
     *
     * @return array{employees: array<int, array<string, mixed>>, total_commission: float}
     */
    public function liveOverview(Company $company, ?int $userId, string $start, string $end): array
    {
        $employees = $company->users()
            ->wherePivot('status', 'active')
            ->when($userId !== null, fn ($query) => $query->where('users.id', $userId))
            ->orderBy('name')
            ->get();

        $rows = [];
        $total = 0.0;

        foreach ($employees as $employee) {
            $preview = $this->preview($company, (int) $employee->id, $start, $end, true);
            $eligible = collect($preview['rows'])->where('eligible', true);
            $commission = (float) $preview['total_commission'];
            $total += $commission;

            $rows[] = [
                'user_id' => $employee->id,
                'employee' => $employee->name,
                'eligible_sales' => $eligible->count(),
                'net_sales' => (float) $preview['total_base'],
                'commission_earned' => $commission,
            ];
        }

        return [
            'employees' => $rows,
            'total_commission' => round($total, 2),
        ];
    }

    /**
     * Sales already allocated to a non-void calculation.
     *
     * @return int[]
     */
    private function allocatedSaleIds(int $companyId, int $userId, string $start, string $end): array
    {
        return CommissionEntry::query()
            ->join('commission_calculations as c', 'c.id', '=', 'commission_entries.calculation_id')
            ->where('c.company_id', $companyId)
            ->where('c.user_id', $userId)
            ->where('c.status', '!=', 'void')
            ->whereDate('commission_entries.sale_date', '>=', $start)
            ->whereDate('commission_entries.sale_date', '<=', $end)
            ->pluck('commission_entries.sale_id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }

    /**
     * @return Collection<int, CommissionCalculation>
     */
    public function history(
        Company $company,
        ?int $userId = null,
        ?string $status = null,
        ?string $from = null,
        ?string $to = null,
    ): Collection {
        return CommissionCalculation::forCompany($company->id)
            ->when($userId !== null, fn ($q) => $q->where('user_id', $userId))
            ->when($status !== null && $status !== '', fn ($q) => $q->where('status', $status))
            ->when($from !== null && $from !== '', fn ($q) => $q->whereDate('period_end', '>=', $from))
            ->when($to !== null && $to !== '', fn ($q) => $q->whereDate('period_start', '<=', $to))
            ->with(['user', 'adjustments'])
            ->orderByDesc('period_start')
            ->orderByDesc('id')
            ->get();
    }
}
