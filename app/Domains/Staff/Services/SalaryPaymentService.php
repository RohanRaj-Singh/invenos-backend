<?php

namespace App\Domains\Staff\Services;

use App\Domains\Expenses\Services\ExpenseService;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\FinancialTransaction;
use App\Models\StaffLedgerEntry;
use App\Models\StaffProfile;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * One salary payment = one cash posting, represented by three records:
 * the expense (accounting), the staff ledger payment (individual history), and
 * the financial transaction (cash).
 *
 * No parallel salary ledger: the expense owns the cash row and the staff entry
 * links to the very same row.
 */
class SalaryPaymentService
{
    public function __construct(
        private readonly ExpenseService $expenses,
        private readonly StaffLedgerService $staffLedger,
    ) {}

    /**
     * @return array{entry: StaffLedgerEntry, expense: Expense|null}
     */
    public function pay(StaffProfile $staff, array $data, User $actor): array
    {
        $amount = round((float) ($data['amount'] ?? 0), 2);

        if ($amount <= 0) {
            throw ValidationException::withMessages(['amount' => 'Amount must be greater than zero.']);
        }

        $method = in_array($data['method'] ?? null, ['cash', 'card', 'transfer', 'easypaisa', 'jazzcash'], true)
            ? $data['method']
            : 'cash';
        $date = $data['date'] ?? now()->toDateString();
        $description = trim((string) ($data['description'] ?? '')) ?: null;
        $eventKey = trim((string) ($data['event_key'] ?? '')) ?: null;

        return DB::transaction(function () use ($staff, $amount, $method, $date, $description, $eventKey, $actor) {
            $locked = StaffProfile::forCompany((int) $staff->company_id)
                ->lockForUpdate()
                ->findOrFail($staff->id);

            // A retry must return the first result, never post again.
            if ($eventKey !== null) {
                $existing = StaffLedgerEntry::forCompany((int) $locked->company_id)
                    ->where('event_key', $eventKey)
                    ->first();

                if ($existing !== null) {
                    return ['entry' => $existing, 'expense' => $this->expenseFor($existing)];
                }
            }

            $organizationId = $locked->company?->organization_id;

            if ($organizationId === null) {
                throw ValidationException::withMessages([
                    'staff' => 'The staff member is not attached to an organization.',
                ]);
            }

            $category = $this->salaryCategory((int) $organizationId);

            // The expense posts the single cash row.
            $expense = $this->expenses->create([
                'category_id' => $category->id,
                'amount' => $amount,
                'paid_to' => $locked->display_name,
                'payment_method' => $method,
                'notes' => trim(($description ? $description.' ' : '').'(Salary · Staff #'.$locked->id.')'),
                'date' => $date,
            ], $actor->name);

            $cash = FinancialTransaction::forCompany((int) $locked->company_id)
                ->where('source_type', 'expense')
                ->where('source_id', $expense->id)
                ->whereNull('reversal_of_id')
                ->latest('id')
                ->firstOrFail();

            // Link the same cash row; no second payout.
            $entry = $this->staffLedger->record($locked, [
                'entry_type' => 'salary',
                'kind' => 'paid',
                'amount' => $amount,
                'date' => $date,
                'method' => $method,
                'description' => $description ?: 'Salary payment',
                'event_key' => $eventKey,
                'financial_transaction_id' => $cash->id,
            ], $actor);

            return ['entry' => $entry, 'expense' => $expense];
        });
    }

    /**
     * Reverse a salary payment and the expense that represents it. The cash
     * row is reversed once by the staff ledger.
     */
    public function reverse(StaffLedgerEntry $entry, User $actor, ?string $reason = null): StaffLedgerEntry
    {
        return DB::transaction(function () use ($entry, $actor, $reason) {
            $locked = StaffLedgerEntry::forCompany((int) $entry->company_id)
                ->lockForUpdate()
                ->findOrFail($entry->id);

            $expense = $this->expenseFor($locked);

            $reversal = $this->staffLedger->reverse($locked, $actor, $reason);

            // Keep expense reports agreeing with the reversed cash row.
            if ($expense !== null && ! $expense->trashed()) {
                $expense->forceFill([
                    'delete_reason' => 'Reversed with salary payment',
                    'deleted_by' => $actor->id,
                ])->save();
                $expense->delete();
            }

            return $reversal;
        });
    }

    /**
     * Recent actual salary payments (newest first), excluding reversals.
     */
    public function recentPayments(StaffProfile $staff, int $limit = 3): array
    {
        return StaffLedgerEntry::forCompany((int) $staff->company_id)
            ->where('staff_profile_id', $staff->id)
            ->where('entry_type', 'salary')
            ->where('kind', 'paid')
            ->where('direction', 'debit')
            ->whereNull('reversal_of_id')
            ->whereNull('reversed_at')
            ->with('financialTransaction:id,reference,method')
            ->orderByDesc('date')->orderByDesc('id')
            ->limit($limit)
            ->get()
            ->map(fn (StaffLedgerEntry $entry) => [
                'id' => $entry->id,
                'date' => $entry->date?->format('Y-m-d'),
                'amount' => (float) $entry->amount,
                'method' => $entry->financialTransaction?->method,
                'description' => $entry->description,
            ])
            ->all();
    }

    public function totalPaid(StaffProfile $staff): float
    {
        return round((float) StaffLedgerEntry::forCompany((int) $staff->company_id)
            ->where('staff_profile_id', $staff->id)
            ->where('entry_type', 'salary')
            ->where('kind', 'paid')
            ->where('direction', 'debit')
            ->whereNull('reversal_of_id')
            ->whereNull('reversed_at')
            ->sum('amount'), 2);
    }

    private function salaryCategory(int $organizationId): ExpenseCategory
    {
        // Prefer the organization's own category; tolerate legacy global rows.
        $existing = ExpenseCategory::query()
            ->where('name', 'Salaries')
            ->where(function ($q) use ($organizationId) {
                $q->where('organization_id', $organizationId)->orWhereNull('organization_id');
            })
            ->orderByRaw('organization_id IS NULL')
            ->first();

        if ($existing !== null) {
            return $existing;
        }

        return ExpenseCategory::create([
            'organization_id' => $organizationId,
            'name' => 'Salaries',
            'description' => 'Staff salary payments',
            'color' => '#ef4444',
            'icon' => 'Wallet',
            'active' => true,
        ]);
    }

    private function expenseFor(StaffLedgerEntry $entry): ?Expense
    {
        if ($entry->financial_transaction_id === null) {
            return null;
        }

        $cash = FinancialTransaction::forCompany((int) $entry->company_id)
            ->find($entry->financial_transaction_id);

        if ($cash === null || $cash->source_type !== 'expense' || $cash->source_id === null) {
            return null;
        }

        return Expense::withTrashed()
            ->where('company_id', $entry->company_id)
            ->find($cash->source_id);
    }
}
