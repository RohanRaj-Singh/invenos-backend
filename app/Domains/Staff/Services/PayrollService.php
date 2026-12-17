<?php

namespace App\Domains\Staff\Services;

use App\Models\Company;
use App\Models\PayrollItem;
use App\Models\PayrollRun;
use App\Models\StaffLedgerEntry;
use App\Models\StaffProfile;
use App\Models\StaffSalaryStructure;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Monthly payroll.
 *
 * Salary is an obligation when a run is approved (earned entry) and a
 * settlement when it is paid. Deductions are stored but default to zero: no
 * deduction policy has been agreed, so none is applied automatically.
 */
class PayrollService
{
    public function __construct(
        private readonly StaffLedgerService $staffLedger,
    ) {}

    public function setSalary(StaffProfile $staff, float $monthly, string $effectiveFrom, User $actor, ?string $notes = null): StaffSalaryStructure
    {
        if ($monthly < 0) {
            throw ValidationException::withMessages(['monthly_salary' => 'Salary cannot be negative.']);
        }

        return StaffSalaryStructure::updateOrCreate(
            [
                'company_id' => $staff->company_id,
                'staff_profile_id' => $staff->id,
                'effective_from' => $effectiveFrom,
            ],
            [
                'monthly_salary' => round($monthly, 2),
                'notes' => $notes,
                'created_by' => $actor->id,
            ],
        );
    }

    public function salaryFor(StaffProfile $staff, string $asOf): ?StaffSalaryStructure
    {
        return StaffSalaryStructure::query()
            ->where('staff_profile_id', $staff->id)
            ->whereDate('effective_from', '<=', $asOf)
            ->orderByDesc('effective_from')
            ->first();
    }

    public function createRun(Company $company, string $from, string $to, User $actor): PayrollRun
    {
        if ($to < $from) {
            throw ValidationException::withMessages(['period_end' => 'The period end must be after its start.']);
        }

        return DB::transaction(function () use ($company, $from, $to) {
            $exists = PayrollRun::forCompany($company->id)
                ->where('period_start', $from)
                ->where('period_end', $to)
                ->exists();

            if ($exists) {
                throw ValidationException::withMessages(['period_start' => 'A payroll run already exists for this period.']);
            }

            $run = PayrollRun::create([
                'company_id' => $company->id,
                'period_start' => $from,
                'period_end' => $to,
                'status' => 'draft',
            ]);

            $total = 0.0;
            $staff = StaffProfile::forCompany($company->id)->where('status', 'active')->get();

            foreach ($staff as $person) {
                $structure = $this->salaryFor($person, $to);

                if ($structure === null || (float) $structure->monthly_salary <= 0) {
                    continue;
                }

                $earned = round((float) $structure->monthly_salary, 2);
                $adjustments = 0.0;
                $deductions = 0.0;

                PayrollItem::create([
                    'payroll_run_id' => $run->id,
                    'staff_profile_id' => $person->id,
                    'monthly_salary' => $earned,
                    'salary_earned' => $earned,
                    'adjustments' => $adjustments,
                    'deductions' => $deductions,
                    'net_payable' => round($earned + $adjustments - $deductions, 2),
                    'status' => 'draft',
                ]);

                $total += $earned;
            }

            if ($total <= 0) {
                throw ValidationException::withMessages([
                    'period_start' => 'No active staff have a salary configured for this period.',
                ]);
            }

            $run->update(['total_earned' => round($total, 2)]);

            return $run->fresh('items.staff');
        });
    }

    public function approveRun(PayrollRun $run, User $actor): PayrollRun
    {
        return DB::transaction(function () use ($run, $actor) {
            $locked = $this->lockRun($run);

            if ($locked->status !== 'draft') {
                throw ValidationException::withMessages(['run' => 'Only a draft run can be approved.']);
            }

            // Recognize no later than approval: a run approved mid-period must
            // not post its cost into a future period.
            $earnedDate = $locked->period_end->greaterThan(now())
                ? now()->toDateString()
                : $locked->period_end->format('Y-m-d');

            foreach ($locked->items()->with('staff')->get() as $item) {
                if ($item->staff === null) {
                    continue;
                }

                // The obligation is recorded once; payment never repeats it.
                $entry = $this->staffLedger->record($item->staff, [
                    'entry_type' => 'salary',
                    'kind' => 'earned',
                    'amount' => (float) $item->salary_earned,
                    'date' => $earnedDate,
                    'description' => 'Salary '.$locked->period_start->format('Y-m-d').' to '.$locked->period_end->format('Y-m-d'),
                    'reference_type' => 'payroll_run',
                    'reference_id' => $locked->id,
                    'event_key' => 'payroll-earned:'.$item->id,
                ], $actor);

                $item->update(['staff_earned_entry_id' => $entry->id, 'status' => 'approved']);
            }

            $locked->update([
                'status' => 'approved',
                'approved_by' => $actor->id,
                'approved_at' => now(),
            ]);

            return $locked->fresh('items.staff');
        });
    }

    /**
     * Pay part or all of one salary item.
     *
     * The item's paid amount and the staff ledger are written in one
     * transaction with one idempotent event key per payment, so a payroll item
     * can never show unpaid salary while the ledger already paid it.
     */
    public function payItem(PayrollItem $item, float $amount, string $method, User $actor): PayrollItem
    {
        return DB::transaction(function () use ($item, $amount, $method, $actor) {
            $run = PayrollRun::forCompany((int) $item->run()->value('company_id'))
                ->lockForUpdate()->findOrFail($item->payroll_run_id);
            $locked = PayrollItem::where('payroll_run_id', $run->id)
                ->lockForUpdate()->findOrFail($item->id);

            if (! in_array($run->status, ['approved', 'paid'], true)) {
                throw ValidationException::withMessages(['run' => 'Approve the payroll run before paying it.']);
            }

            if ($locked->status === 'paid') {
                throw ValidationException::withMessages(['item' => 'This salary is already fully paid.']);
            }

            $outstanding = round((float) $locked->net_payable - (float) $locked->paid_amount, 2);
            $amount = round($amount, 2);

            if ($amount <= 0 || $amount > $outstanding + 0.001) {
                throw ValidationException::withMessages([
                    'amount' => "Enter an amount between 0.01 and {$outstanding}.",
                ]);
            }

            $staff = StaffProfile::forCompany((int) $run->company_id)->findOrFail($locked->staff_profile_id);
            $sequence = StaffLedgerEntry::forCompany((int) $run->company_id)
                ->where('event_key', 'like', 'payroll-paid:'.$locked->id.':%')
                ->count() + 1;

            $entry = $this->staffLedger->record($staff, [
                'entry_type' => 'salary',
                'kind' => 'paid',
                'amount' => $amount,
                'date' => now()->toDateString(),
                'method' => $method,
                'description' => 'Salary payment',
                'reference_type' => 'payroll_run',
                'reference_id' => $run->id,
                'event_key' => 'payroll-paid:'.$locked->id.':'.$sequence,
            ], $actor);

            $newPaid = round((float) $locked->paid_amount + $amount, 2);

            $locked->update([
                'staff_paid_entry_id' => $entry->id,
                'paid_amount' => $newPaid,
                'status' => $newPaid >= (float) $locked->net_payable - 0.001 ? 'paid' : 'approved',
            ]);

            $this->refreshRunTotals($run);

            return $locked->fresh('staff');
        });
    }

    public function payRun(PayrollRun $run, string $method, User $actor): PayrollRun
    {
        return DB::transaction(function () use ($run, $method, $actor) {
            $locked = $this->lockRun($run);

            if ($locked->status !== 'approved') {
                throw ValidationException::withMessages(['run' => 'Only an approved run can be paid.']);
            }

            foreach ($locked->items()->get() as $item) {
                $outstanding = round((float) $item->net_payable - (float) $item->paid_amount, 2);

                if ($outstanding > 0) {
                    $this->payItem($item, $outstanding, $method, $actor);
                }
            }

            return $locked->fresh('items.staff');
        });
    }

    private function refreshRunTotals(PayrollRun $run): void
    {
        $paid = (float) PayrollItem::where('payroll_run_id', $run->id)->sum('paid_amount');
        $allPaid = ! PayrollItem::where('payroll_run_id', $run->id)->where('status', '!=', 'paid')->exists();

        $run->update([
            'total_paid' => round($paid, 2),
            'status' => $allPaid ? 'paid' : 'approved',
        ]);
    }

    private function lockRun(PayrollRun $run): PayrollRun
    {
        return PayrollRun::forCompany((int) $run->company_id)->lockForUpdate()->findOrFail($run->id);
    }
}
