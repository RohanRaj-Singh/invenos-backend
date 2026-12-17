<?php

namespace App\Http\Controllers;

use App\Domains\Company\Services\CompanyScope;
use App\Domains\Expenses\Services\ExpenseService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ExpenseController extends Controller
{
    public function __construct(
        private readonly ExpenseService $expenses,
    ) {}

    public function index(Request $request): Response
    {
        $data = $this->expenses->indexData($request->boolean('deleted'));

        return Inertia::render('expenses/ExpenseList', $data);
    }

    public function create(): Response
    {
        return Inertia::render('expenses/ExpenseForm', [
            'categories' => $this->expenses->categories(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'category_id' => 'required|integer|exists:expense_categories,id',
            'paid_to' => 'nullable|string|max:255',
            'payment_method' => 'nullable|string|max:50',
            'notes' => 'nullable|string|max:2000',
            'date' => 'nullable|date',
        ]);

        $this->expenses->create($data, auth()->user()?->name);

        return redirect()->route('expenses.index')
            ->with('success', 'Expense recorded successfully.');
    }

    public function show(int $id): Response
    {
        return Inertia::render('expenses/ExpenseDetail', [
            'expense' => $this->expenses->find($id)->toArray(),
        ]);
    }

    public function edit(int $id): Response
    {
        return Inertia::render('expenses/ExpenseForm', [
            'expense' => $this->expenses->find($id)->toArray(),
            'categories' => $this->expenses->categories(),
        ]);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $data = $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'category_id' => 'required|integer|exists:expense_categories,id',
            'paid_to' => 'nullable|string|max:255',
            'payment_method' => 'nullable|string|max:50',
            'notes' => 'nullable|string|max:2000',
            'date' => 'nullable|date',
        ]);

        $this->expenses->update($id, $data, auth()->user()?->name);

        return redirect()->route('expenses.index')
            ->with('success', 'Expense updated successfully.');
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $organizationId = app(CompanyScope::class)->organizationId();

        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('expense_categories', 'name')->where('organization_id', $organizationId),
            ],
            'description' => 'nullable|string|max:255',
            'color' => 'nullable|string|max:7',
        ]);

        $this->expenses->createCategory($data['name'], $data['description'] ?? null, $data['color'] ?? '#78716c');

        return back()->with('success', 'Expense category created.');
    }

    public function updateCategory(Request $request, int $id): RedirectResponse
    {
        $organizationId = app(CompanyScope::class)->organizationId();

        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('expense_categories', 'name')
                    ->where('organization_id', $organizationId)
                    ->ignore($id),
            ],
            'description' => 'nullable|string|max:255',
            'color' => 'nullable|string|max:7',
        ]);

        $this->expenses->updateCategory($id, $data);

        return back()->with('success', 'Expense category updated.');
    }

    public function archiveCategory(int $id): RedirectResponse
    {
        $this->expenses->archiveCategory($id);

        return back()->with('success', 'Expense category archived.');
    }

    public function listCategories(): Response
    {
        return Inertia::render('expenses/ExpenseCategories', [
            'categories' => $this->expenses->categories(),
        ]);
    }

    public function report(Request $request): Response
    {
        $from = $request->input('date_from') ?: now()->startOfMonth()->toDateString();
        $to = $request->input('date_to') ?: now()->toDateString();

        return Inertia::render('expenses/ExpenseReport', [
            'report' => $this->expenses->report($from, $to),
            'filters' => ['date_from' => $from, 'date_to' => $to],
        ]);
    }

    public function destroy(int $id): RedirectResponse
    {
        $this->expenses->delete($id, auth()->user());

        return redirect()->route('expenses.index')
            ->with('success', 'Expense moved to deleted and its cash posting reversed.');
    }

    public function restore(int $id): RedirectResponse
    {
        $this->expenses->restore($id, auth()->user());

        return redirect()->route('expenses.index')
            ->with('success', 'Expense restored and its cash posting re-applied.');
    }
}
