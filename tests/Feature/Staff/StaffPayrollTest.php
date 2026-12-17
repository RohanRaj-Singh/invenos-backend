<?php

namespace Tests\Feature\Staff;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Staff\Services\StaffLedgerService;
use App\Models\Company;
use App\Models\FinancialTransaction;
use App\Models\PayrollItem;
use App\Models\PayrollRun;
use App\Models\StaffProfile;
use App\Models\User;
use Tests\Feature\Company\CompanyTestCase;

class StaffPayrollTest extends CompanyTestCase
{
    private Company $company;

    private User $admin;

    private StaffProfile $staff;

    protected function setUp(): void
    {
        parent::setUp();

        $this->company = $this->company($this->organization('PAY'), 'PAY-A');
        $this->admin = $this->user();
        $this->member($this->admin, $this->company, CompanyRole::Admin);

        $this->staff = StaffProfile::create([
            'company_id' => $this->company->id,
            'display_name' => 'Salaried Employee',
            'category' => 'employee',
            'relationship' => 'internal',
        ]);
    }

    public function test_approval_posts_the_obligation_once_and_payment_settles_it(): void
    {
        $run = $this->draftRun(50000);

        $this->actingInCompany($this->admin, $this->company)
            ->post("/staff/payroll/runs/{$run->id}/approve")
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $ledger = app(StaffLedgerService::class);
        $this->assertSame('approved', $run->fresh()->status);
        $this->assertSame(50000.0, $ledger->summary($this->staff->fresh())['balance']);
        $this->assertSame(50000.0, $ledger->expenseBetween($this->company->id, '2000-01-01', now()->addDay()->toDateString()));

        $this->actingInCompany($this->admin, $this->company)
            ->post("/staff/payroll/runs/{$run->id}/pay", ['method' => 'cash'])
            ->assertRedirect();

        $this->assertSame(0.0, $ledger->summary($this->staff->fresh())['balance']);
        // The payment is a settlement, never a second expense.
        $this->assertSame(50000.0, $ledger->expenseBetween($this->company->id, '2000-01-01', now()->addDay()->toDateString()));
        $this->assertSame(1, FinancialTransaction::forCompany($this->company->id)
            ->where('source_type', 'staff')->where('type', 'payout')->where('amount', 50000)->count());
    }

    public function test_partial_salary_payment_keeps_the_item_and_the_ledger_consistent(): void
    {
        $run = $this->draftRun(50000);
        $this->actingInCompany($this->admin, $this->company)->post("/staff/payroll/runs/{$run->id}/approve");

        $item = PayrollItem::where('payroll_run_id', $run->id)->firstOrFail();
        $ledger = app(StaffLedgerService::class);

        $this->actingInCompany($this->admin, $this->company)
            ->post("/staff/payroll/runs/{$run->id}/items/{$item->id}/pay", ['amount' => 30000, 'method' => 'cash'])
            ->assertRedirect();

        $item->refresh();
        $this->assertSame(30000.0, (float) $item->paid_amount);
        $this->assertSame('approved', $item->status);
        $this->assertSame(30000.0, (float) PayrollRun::find($run->id)->total_paid);
        $this->assertSame(20000.0, $ledger->summary($this->staff->fresh())['balance']);

        $this->actingInCompany($this->admin, $this->company)
            ->post("/staff/payroll/runs/{$run->id}/items/{$item->id}/pay", ['amount' => 25000, 'method' => 'cash'])
            ->assertSessionHasErrors('amount');

        $this->actingInCompany($this->admin, $this->company)
            ->post("/staff/payroll/runs/{$run->id}/items/{$item->id}/pay", ['amount' => 20000, 'method' => 'cash'])
            ->assertRedirect();

        $this->assertSame(0.0, $ledger->summary($this->staff->fresh())['balance']);
        $this->assertSame('paid', PayrollRun::find($run->id)->status);
    }

    public function test_a_manual_salary_payment_cannot_bypass_an_approved_payroll_item(): void
    {
        $run = $this->draftRun(50000);
        $this->actingInCompany($this->admin, $this->company)->post("/staff/payroll/runs/{$run->id}/approve");

        $this->actingInCompany($this->admin, $this->company)
            ->post("/staff/{$this->staff->id}/entries", [
                'action' => 'salary_paid',
                'amount' => 10000,
                'event_key' => 'bypass-attempt',
            ])
            ->assertSessionHasErrors('action');
    }

    public function test_deductions_are_stored_but_not_applied_by_default(): void
    {
        $run = $this->draftRun(50000);
        $item = PayrollItem::where('payroll_run_id', $run->id)->firstOrFail();

        $this->assertSame(0.0, (float) $item->deductions);
        $this->assertSame((float) $item->salary_earned, (float) $item->net_payable);
    }

    public function test_a_run_cannot_be_approved_twice(): void
    {
        $run = $this->draftRun(50000);

        $this->actingInCompany($this->admin, $this->company)->post("/staff/payroll/runs/{$run->id}/approve");
        $this->actingInCompany($this->admin, $this->company)
            ->post("/staff/payroll/runs/{$run->id}/approve")
            ->assertSessionHasErrors('run');

        $this->assertSame('approved', $run->fresh()->status);
        $this->assertSame(1, \App\Models\StaffLedgerEntry::forCompany($this->company->id)
            ->where('reference_type', 'payroll_run')->where('kind', 'earned')->count());
    }

    private function draftRun(float $salary): PayrollRun
    {
        $this->actingInCompany($this->admin, $this->company)
            ->post('/staff/payroll/salaries', [
                'staff_profile_id' => $this->staff->id,
                'monthly_salary' => $salary,
                'effective_from' => now()->startOfMonth()->toDateString(),
            ])
            ->assertRedirect();

        $this->actingInCompany($this->admin, $this->company)
            ->post('/staff/payroll/runs', [
                'period_start' => now()->startOfMonth()->toDateString(),
                'period_end' => now()->endOfMonth()->toDateString(),
            ])
            ->assertRedirect();

        return PayrollRun::forCompany($this->company->id)->firstOrFail();
    }
}
