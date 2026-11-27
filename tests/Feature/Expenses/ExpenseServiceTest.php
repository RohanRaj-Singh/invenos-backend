<?php

namespace Tests\Feature\Expenses;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Expenses\Services\ExpenseService;
use App\Models\ExpenseCategory;
use App\Models\FinancialTransaction;
use Tests\Feature\Company\CompanyTestCase;

class ExpenseServiceTest extends CompanyTestCase
{
    public function test_create_posts_one_idempotent_cash_row(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $category = ExpenseCategory::create([
            'name' => 'Utilities',
            'description' => 'Utility bills',
            'color' => '#123456',
            'icon' => 'Wallet',
            'active' => true,
        ]);

        $expense = app(ExpenseService::class)->create([
            'category_id' => $category->id,
            'amount' => 1500,
            'paid_to' => 'Power Company',
            'payment_method' => 'cash',
            'date' => now()->toDateString(),
        ], 'Tester');

        $this->assertSame($company->id, $expense->company_id);
        $this->assertSame(1, FinancialTransaction::where('source_type', 'expense')
            ->where('source_id', $expense->id)
            ->where('type', 'payout')
            ->count());
    }

    public function test_update_reverses_the_previous_cash_row(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $category = ExpenseCategory::create([
            'name' => 'Rent',
            'description' => '',
            'color' => '#123456',
            'icon' => 'Wallet',
            'active' => true,
        ]);

        $service = app(ExpenseService::class);
        $expense = $service->create([
            'category_id' => $category->id,
            'amount' => 1000,
            'payment_method' => 'cash',
            'date' => now()->toDateString(),
        ], 'Tester');

        $service->update($expense->id, [
            'category_id' => $category->id,
            'amount' => 1200,
            'payment_method' => 'cash',
            'date' => now()->toDateString(),
        ], 'Tester');

        $this->assertSame(2, FinancialTransaction::where('source_type', 'expense')
            ->where('source_id', $expense->id)
            ->whereNull('reversed_at')
            ->count());
        $this->assertSame(1200.0, (float) FinancialTransaction::where('source_type', 'expense')
            ->where('source_id', $expense->id)
            ->whereNull('reversed_at')
            ->whereNull('reversal_of_id')
            ->value('amount'));
    }

    public function test_category_listing_includes_spend_totals(): void
    {
        $organization = $this->organization();
        $company = $this->company($organization);
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $category = ExpenseCategory::create([
            'name' => 'Supplies',
            'description' => '',
            'color' => '#123456',
            'icon' => 'Wallet',
            'active' => true,
        ]);

        $service = app(ExpenseService::class);
        $service->create([
            'category_id' => $category->id,
            'amount' => 250,
            'payment_method' => 'cash',
            'date' => now()->toDateString(),
        ], 'Tester');

        $row = collect($service->categories())->firstWhere('id', $category->id);

        $this->assertSame(1, $row['expense_count']);
        $this->assertSame(250.0, $row['total_spent']);
    }
}
