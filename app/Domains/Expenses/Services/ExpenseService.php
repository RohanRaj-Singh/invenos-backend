<?php

namespace App\Domains\Expenses\Services;

use App\Domains\Company\Services\CompanyGuard;
use App\Domains\Ledger\CashLedgerService;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\FinancialTransaction;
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
    public function indexData(): array
    {
        return [
            'expenses' => Expense::with('category')
                ->orderBy('date', 'desc')
                ->orderBy('created_at', 'desc')
                ->take(50)
                ->get()
                ->toArray(),
            'categories' => $this->categories(),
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

    public function delete(int $id, ?string $actor = null): void
    {
        DB::transaction(function () use ($id, $actor) {
            $expense = Expense::findOrFail($id);

            FinancialTransaction::where('source_type', 'expense')
                ->where('source_id', $expense->id)
                ->whereNull('reversed_at')
                ->get()
                ->each(fn (FinancialTransaction $transaction) => $this->ledger->reverse($transaction, 'Expense deleted', $actor));

            $expense->delete();
        });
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
