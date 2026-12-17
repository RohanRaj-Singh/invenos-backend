<?php

namespace App\Domains\Expenses\Services;

use App\Domains\Company\Services\CompanyGuard;
use App\Domains\Ledger\CashLedgerService;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\FinancialTransaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class ExpenseService
{
    public function __construct(
        private readonly CashLedgerService $ledger,
    ) {}

    public function find(int $id): Expense
    {
        return Expense::with('category')->findOrFail($id);
    }

    /**
     * @return array{expenses: array, categories: array}
     */
    public function indexData(bool $showDeleted = false): array
    {
        $query = Expense::with('category')
            ->orderBy('date', 'desc')
            ->orderBy('created_at', 'desc');

        if ($showDeleted) {
            $query->onlyTrashed();
        }

        return [
            'expenses' => $query->take(50)->get()->toArray(),
            'categories' => $this->categories(),
            'showDeleted' => $showDeleted,
        ];
    }

    public function categories(): array
    {
        return ExpenseCategory::query()
            ->withCount('expenses')
            ->withSum('expenses', 'amount')
            ->orderBy('name')
            ->get()
            ->map(fn (ExpenseCategory $category) => [
                'id' => $category->id,
                'name' => $category->name,
                'description' => $category->description,
                'color' => $category->color,
                'icon' => $category->icon,
                'active' => (bool) $category->active,
                'expense_count' => (int) ($category->expenses_count ?? 0),
                'total_spent' => (float) ($category->expenses_sum_amount ?? 0),
            ])
            ->all();
    }

    public function create(array $data, ?string $actor = null): Expense
    {
        app(CompanyGuard::class)->expenseCategory((int) $data['category_id']);

        return DB::transaction(function () use ($data, $actor) {
            $expense = Expense::create([
                'expense_number' => 'EXP-' . now()->format('ymd') . '-' . str_pad((string) random_int(1, 9999), 4, '0', STR_PAD_LEFT),
                'date' => $data['date'] ?? now()->format('Y-m-d'),
                'category_id' => $data['category_id'],
                'amount' => $data['amount'],
                'paid_to' => $data['paid_to'] ?? '',
                'payment_method' => $data['payment_method'] ?? 'cash',
                'notes' => $data['notes'] ?? null,
                'created_by' => $actor ?? 'System',
            ]);

            $this->ledger->record([
                'contact_id' => null,
                'direction' => 'out',
                'type' => 'payout',
                'date' => \Illuminate\Support\Carbon::parse($expense->date)->format('Y-m-d'),
                'amount' => (float) $expense->amount,
                'method' => $expense->payment_method ?: 'cash',
                'reference' => $expense->expense_number,
                'description' => 'Expense: ' . ($expense->paid_to ?: 'N/A'),
                'source_type' => 'expense',
                'source_id' => $expense->id,
                'event_key' => 'expense:' . $expense->id,
                'created_by' => $actor ?? 'System',
            ]);

            DB::afterCommit(fn () => event(new \App\Events\ExpenseRecorded(
                (int) $expense->id,
                (int) $expense->company_id,
            )));

            return $expense->fresh('category');
        });
    }

    public function update(int $id, array $data, ?string $actor = null): Expense
    {
        app(CompanyGuard::class)->expenseCategory((int) $data['category_id']);

        return DB::transaction(function () use ($id, $data, $actor) {
            $expense = Expense::findOrFail($id);
            $expense->update([
                'amount' => $data['amount'],
                'category_id' => $data['category_id'],
                'paid_to' => $data['paid_to'] ?? '',
                'payment_method' => $data['payment_method'] ?? 'cash',
                'notes' => $data['notes'] ?? null,
                'date' => $data['date'] ?? now()->format('Y-m-d'),
            ]);

            // An edited expense is a reversed posting plus a new one.
            $previous = FinancialTransaction::where('source_type', 'expense')
                ->where('source_id', $expense->id)
                ->whereNull('reversed_at')
                ->orderByDesc('id')
                ->first();

            if ($previous) {
                $this->ledger->reverse($previous, 'Expense updated', $actor);
            }

            $this->ledger->record([
                'contact_id' => null,
                'direction' => 'out',
                'type' => 'payout',
                'date' => \Illuminate\Support\Carbon::parse($expense->date)->format('Y-m-d'),
                'amount' => (float) $expense->amount,
                'method' => $expense->payment_method ?: 'cash',
                'reference' => $expense->expense_number,
                'description' => 'Expense: ' . ($expense->paid_to ?: 'N/A'),
                'source_type' => 'expense',
                'source_id' => $expense->id,
                'event_key' => 'expense:' . $expense->id . ':' . now()->format('YmdHis'),
                'created_by' => $actor ?? 'System',
            ]);

            return $expense->fresh('category');
        });
    }

    public function delete(int $id, ?User $actor = null): void
    {
        DB::transaction(function () use ($id, $actor) {
            $expense = Expense::lockForUpdate()->findOrFail($id);

            // Only active originals: a compensating row is not a posting.
            FinancialTransaction::where('source_type', 'expense')
                ->where('source_id', $expense->id)
                ->whereNull('reversed_at')
                ->whereNull('reversal_of_id')
                ->get()
                ->each(fn (FinancialTransaction $transaction) => $this->ledger->reverse($transaction, 'Expense deleted', $actor?->name));

            $expense->forceFill([
                'delete_reason' => 'Deleted from expense module',
                'deleted_by' => $actor?->id,
            ])->save();

            $expense->delete();
        });
    }

    /**
     * Undo a soft delete and make sure exactly one cash row is active again.
     */
    public function restore(int $id, ?User $actor = null): Expense
    {
        return DB::transaction(function () use ($id, $actor) {
            $expense = Expense::withTrashed()->lockForUpdate()->findOrFail($id);

            if (! $expense->trashed()) {
                return $expense;
            }

            $expense->restore();
            $expense->forceFill(['delete_reason' => null, 'deleted_by' => null])->save();

            $hasActiveCash = FinancialTransaction::where('source_type', 'expense')
                ->where('source_id', $expense->id)
                ->whereNull('reversed_at')
                ->whereNull('reversal_of_id')
                ->whereNull('restoration_of_id')
                ->exists();

            if (! $hasActiveCash) {
                // Deterministic key: a retry after a partial failure cannot
                // post a second live payout for the same expense state.
                $sequence = FinancialTransaction::where('source_type', 'expense')
                    ->where('source_id', $expense->id)
                    ->count() + 1;

                $this->ledger->record([
                    'contact_id' => null,
                    'direction' => 'out',
                    'type' => 'payout',
                    'date' => \Illuminate\Support\Carbon::parse($expense->date)->format('Y-m-d'),
                    'amount' => (float) $expense->amount,
                    'method' => $expense->payment_method ?: 'cash',
                    'reference' => $expense->expense_number,
                    'description' => 'Expense restored: '.($expense->paid_to ?: 'N/A'),
                    'source_type' => 'expense',
                    'source_id' => $expense->id,
                    'event_key' => 'expense-restore:'.$expense->id.':'.$sequence,
                    'created_by' => $actor?->name ?? 'System',
                ]);
            }

            return $expense->fresh('category');
        });
    }

    /**
     * Expense summary for a period. Staff compensation and advances are not
     * expenses (they live in the staff ledger), and owner withdrawals are not
     * operating expenses.
     *
     * @return array{period: array, total: float, count: int, by_category: array, by_method: array}
     */
    public function report(string $from, string $to): array
    {
        $rows = Expense::with('category')
            ->whereBetween('date', [$from, $to])
            ->get();

        $byCategory = $rows->groupBy('category_id')
            ->map(fn ($group) => [
                'id' => $group->first()->category_id,
                'category' => $group->first()->category?->name ?? 'Uncategorized',
                'count' => $group->count(),
                'total' => round((float) $group->sum('amount'), 2),
            ])
            ->sortByDesc('total')
            ->values()
            ->all();

        $byMethod = $rows->groupBy('payment_method')
            ->map(fn ($group) => [
                'method' => $group->first()->payment_method ?: 'cash',
                'count' => $group->count(),
                'total' => round((float) $group->sum('amount'), 2),
            ])
            ->sortByDesc('total')
            ->values()
            ->all();

        return [
            'period' => ['from' => $from, 'to' => $to],
            'total' => round((float) $rows->sum('amount'), 2),
            'count' => $rows->count(),
            'by_category' => $byCategory,
            'by_method' => $byMethod,
        ];
    }

    public function createCategory(string $name, ?string $description = null, string $color = '#78716c'): ExpenseCategory
    {
        return ExpenseCategory::create([
            'name' => $name,
            'description' => $description ?? '',
            'color' => $color,
            'icon' => 'Wallet',
            'active' => true,
        ]);
    }

    public function updateCategory(int $id, array $data): ExpenseCategory
    {
        $category = ExpenseCategory::findOrFail($id);
        $category->update([
            'name' => $data['name'],
            'description' => $data['description'] ?? $category->description,
            'color' => $data['color'] ?? $category->color,
        ]);

        return $category->fresh();
    }

    public function archiveCategory(int $id): ExpenseCategory
    {
        $category = ExpenseCategory::findOrFail($id);
        $category->update(['active' => false]);

        return $category->fresh();
    }
}
