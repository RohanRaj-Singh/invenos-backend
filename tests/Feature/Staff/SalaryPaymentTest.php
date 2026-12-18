<?php

namespace Tests\Feature\Staff;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Expenses\Services\ExpenseService;
use App\Domains\Reports\DTOs\ReportFilters;
use App\Domains\Reports\Services\SalesReportService;
use App\Domains\Staff\Services\StaffLedgerService;
use App\Models\Company;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\FinancialTransaction;
use App\Models\StaffLedgerEntry;
use App\Models\StaffProfile;
use App\Models\User;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class SalaryPaymentTest extends CompanyTestCase
{
    private Company $company;

    private User $admin;

    private StaffProfile $staff;

    protected function setUp(): void
    {
        parent::setUp();

        $this->company = $this->company($this->organization('SAL'), 'SAL-A');
        $this->admin = $this->user();
        $this->member($this->admin, $this->company, CompanyRole::Admin);
        app(CompanyContext::class)->set($this->company, collect([$this->company]), CompanyRole::Admin);

        $this->staff = StaffProfile::create([
            'company_id' => $this->company->id,
            'display_name' => 'Ali Worker',
            'category' => 'worker',
            'relationship' => 'external',
        ]);
    }

    public function test_paying_salary_creates_one_expense_one_staff_entry_and_one_cash_posting(): void
    {
        $this->pay(30000)->assertRedirect()->assertSessionHasNoErrors();

        $expense = Expense::firstOrFail();
        $entry = StaffLedgerEntry::forCompany($this->company->id)->where('kind', 'paid')->firstOrFail();
        $cash = FinancialTransaction::forCompany($this->company->id)->where('type', 'payout')->firstOrFail();

        $this->assertSame(1, Expense::count());
        $this->assertSame('Salaries', $expense->category->name);
        $this->assertSame(1, FinancialTransaction::forCompany($this->company->id)->where('type', 'payout')->count());
        $this->assertSame($cash->id, $entry->financial_transaction_id);
        $this->assertSame('expense', $cash->source_type);
        $this->assertSame($expense->id, $cash->source_id);

        // Cash moves once.
        $this->assertSame(30000.0, app(\App\Domains\Ledger\CashLedgerService::class)
            ->summary(now()->toDateString(), now()->toDateString())['total_out']);

        // Expense report contains it.
        $this->assertSame(30000.0, app(ExpenseService::class)
            ->report(now()->toDateString(), now()->toDateString())['total']);

        // P&L counts it once: the expense row, not an extra earned-staff accrual.
        $profit = app(SalesReportService::class)->profit(new ReportFilters(
            dateFrom: now()->toDateString(),
            dateTo: now()->toDateString(),
        ));

        $this->assertSame(0.0, (float) $profit['staff_expense']);
        $this->assertSame(-30000.0, (float) $profit['net_profit']);
    }

    public function test_multiple_payments_in_one_month_are_allowed_and_the_last_three_are_shown(): void
    {
        foreach ([1000, 2000, 3000, 4000] as $amount) {
            $this->pay($amount)->assertRedirect();
        }

        $this->assertSame(4, StaffLedgerEntry::forCompany($this->company->id)->where('kind', 'paid')->count());

        $this->actingInCompany($this->admin, $this->company)
            ->get("/staff/{$this->staff->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('salaryPayments', 3)
                ->where('salaryPayments.0.amount', 4000)
                ->where('salaryPayments.1.amount', 3000)
                ->where('totalSalaryPaid', 10000));
    }

    public function test_changing_the_default_salary_creates_no_obligation_or_payment(): void
    {
        $this->actingInCompany($this->admin, $this->company)
            ->post('/staff/payroll/salaries', [
                'staff_profile_id' => $this->staff->id,
                'monthly_salary' => 50000,
                'effective_from' => now()->toDateString(),
            ])
            ->assertRedirect();

        $this->assertSame(0, StaffLedgerEntry::forCompany($this->company->id)->count());
        $this->assertSame(0, FinancialTransaction::forCompany($this->company->id)->count());
        $this->assertSame(0, Expense::count());
    }

    public function test_a_duplicate_event_key_does_not_duplicate_anything(): void
    {
        $key = (string) Str::uuid();

        $this->pay(5000, $key)->assertRedirect();
        $this->pay(5000, $key)->assertRedirect();

        $this->assertSame(1, Expense::count());
        $this->assertSame(1, StaffLedgerEntry::forCompany($this->company->id)->count());
        $this->assertSame(1, FinancialTransaction::forCompany($this->company->id)->count());
    }

    public function test_a_failed_staff_posting_rolls_back_the_expense_and_cash(): void
    {
        $this->mock(StaffLedgerService::class, function ($mock) {
            $mock->shouldReceive('record')->andThrow(new \RuntimeException('posting failed'));
        });

        $this->pay(7000);

        $this->assertSame(0, Expense::count());
        $this->assertSame(0, FinancialTransaction::forCompany($this->company->id)->count());
    }

    public function test_reversing_a_salary_payment_reverses_cash_and_the_expense(): void
    {
        $this->pay(9000)->assertRedirect();

        $entry = StaffLedgerEntry::forCompany($this->company->id)->where('kind', 'paid')->firstOrFail();

        $this->actingInCompany($this->admin, $this->company)
            ->post("/staff/{$this->staff->id}/entries/{$entry->id}/reverse", ['reason' => 'wrong person'])
            ->assertRedirect();

        $this->assertSoftDeleted('expenses', ['id' => Expense::withTrashed()->firstOrFail()->id]);
        $this->assertSame(0.0, app(StaffLedgerService::class)->summary($this->staff->fresh())['balance']);
        $this->assertSame(0.0, app(\App\Domains\Ledger\CashLedgerService::class)
            ->summary('2000-01-01', now()->toDateString())['closing_balance']);
        $this->assertSame(0.0, app(ExpenseService::class)
            ->report(now()->toDateString(), now()->toDateString())['total']);
    }

    public function test_a_payroll_payout_cannot_be_reversed_from_the_payments_page(): void
    {
        $cash = FinancialTransaction::create([
            'company_id' => $this->company->id,
            'direction' => 'out', 'type' => 'payout', 'date' => now()->toDateString(),
            'amount' => 1000, 'method' => 'cash', 'reference' => 'PAYROLL-1',
            'source_type' => 'staff', 'source_id' => 1,
            'event_key' => 'test:payroll-payout', 'created_by' => 'test',
        ]);

        $this->actingInCompany($this->admin, $this->company)
            ->delete("/payments/{$cash->id}")
            ->assertStatus(422);
    }

    public function test_another_company_cannot_pay_or_read_salary(): void
    {
        $companyB = $this->company($this->company->organization, 'SAL-B');
        $adminB = $this->user();
        $this->member($adminB, $companyB, CompanyRole::Admin);

        $this->actingInCompany($adminB, $companyB)
            ->post("/staff/{$this->staff->id}/salary", ['amount' => 100])
            ->assertNotFound();

        $this->actingInCompany($adminB, $companyB)
            ->get("/staff/{$this->staff->id}")
            ->assertNotFound();
    }

    public function test_a_salesman_cannot_pay_salary(): void
    {
        $salesman = $this->user('salesman');
        $this->member($salesman, $this->company, CompanyRole::Salesman);

        $this->actingInCompany($salesman, $this->company)
            ->post("/staff/{$this->staff->id}/salary", ['amount' => 100])
            ->assertForbidden();
    }

    private function pay(float $amount, ?string $eventKey = null): \Illuminate\Testing\TestResponse
    {
        return $this->actingInCompany($this->admin, $this->company)
            ->post("/staff/{$this->staff->id}/salary", [
                'amount' => $amount,
                'date' => now()->toDateString(),
                'method' => 'cash',
                'description' => 'Monthly salary',
                'event_key' => $eventKey ?? (string) Str::uuid(),
            ]);
    }
}
