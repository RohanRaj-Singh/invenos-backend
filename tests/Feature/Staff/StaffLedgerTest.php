<?php

namespace Tests\Feature\Staff;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Staff\Services\StaffLedgerService;
use App\Models\Company;
use App\Models\FinancialTransaction;
use App\Models\StaffLedgerEntry;
use App\Models\StaffProfile;
use App\Models\User;
use Illuminate\Support\Str;
use Tests\Feature\Company\CompanyTestCase;

class StaffLedgerTest extends CompanyTestCase
{
    private Company $company;

    private User $admin;

    private StaffProfile $staff;

    protected function setUp(): void
    {
        parent::setUp();

        $this->company = $this->company($this->organization('STL'), 'STL-A');
        $this->admin = $this->user();
        $this->member($this->admin, $this->company, CompanyRole::Admin);

        $this->staff = StaffProfile::create([
            'company_id' => $this->company->id,
            'display_name' => 'Master Ali',
            'category' => 'master',
            'relationship' => 'external',
        ]);
    }

    public function test_salary_is_expensed_when_earned_and_not_again_when_paid(): void
    {
        $this->postEntry(['entry_type' => 'salary', 'kind' => 'earned', 'amount' => 50000])
            ->assertRedirect();

        $ledger = app(StaffLedgerService::class);

        $this->assertSame(50000.0, $ledger->summary($this->staff->fresh())['balance']);
        $this->assertSame(50000.0, $ledger->expenseBetween($this->company->id, '2000-01-01', now()->toDateString()));

        $this->postEntry(['entry_type' => 'salary', 'kind' => 'paid', 'amount' => 30000])
            ->assertRedirect();

        $summary = $ledger->summary($this->staff->fresh());

        $this->assertSame(20000.0, $summary['balance']);
        $this->assertSame(20000.0, $summary['payable']);
        // Paying the salary did not create a second expense.
        $this->assertSame(50000.0, $ledger->expenseBetween($this->company->id, '2000-01-01', now()->toDateString()));

        $this->assertSame(1, FinancialTransaction::forCompany($this->company->id)
            ->where('source_type', 'staff')
            ->where('type', 'payout')
            ->where('amount', 30000)
            ->count());
    }

    public function test_a_worker_advance_is_settled_by_an_approved_expense_and_returned_cash(): void
    {
        $ledger = app(StaffLedgerService::class);

        $this->postEntry(['entry_type' => 'advance', 'kind' => 'advance', 'amount' => 10000])->assertRedirect();
        $this->assertSame(-10000.0, $ledger->summary($this->staff->fresh())['balance']);
        $this->assertSame(10000.0, $ledger->summary($this->staff->fresh())['advance_receivable']);

        $this->postEntry(['entry_type' => 'production', 'kind' => 'earned', 'amount' => 8000])->assertRedirect();
        $this->assertSame(-2000.0, $ledger->summary($this->staff->fresh())['balance']);

        $this->postEntry(['entry_type' => 'advance', 'kind' => 'returned', 'amount' => 2000])->assertRedirect();

        $summary = $ledger->summary($this->staff->fresh());

        $this->assertSame(0.0, $summary['balance']);
        $this->assertSame(0.0, $summary['advance_receivable']);
        // Only the approved expense is a cost; the advance and its return are not.
        $this->assertSame(8000.0, $ledger->expenseBetween($this->company->id, '2000-01-01', now()->toDateString()));
    }

    public function test_action_mapping_posts_the_expected_classification(): void
    {
        $this->postEntry(['action' => 'labour_earned', 'amount' => 500, 'description' => 'Order 1 stitching'])
            ->assertRedirect();

        $entry = StaffLedgerEntry::forCompany($this->company->id)->where('kind', 'earned')->firstOrFail();

        $this->assertSame('production', $entry->entry_type);
        $this->assertSame('credit', $entry->direction);
    }

    public function test_an_invalid_type_and_kind_combination_is_rejected(): void
    {
        $this->postEntry(['entry_type' => 'salary', 'kind' => 'advance', 'amount' => 100])
            ->assertSessionHasErrors('kind');

        $this->assertSame(0, StaffLedgerEntry::forCompany($this->company->id)->count());
    }

    public function test_entries_are_idempotent_by_event_key(): void
    {
        $key = (string) Str::uuid();

        $this->postEntry(['entry_type' => 'salary', 'kind' => 'paid', 'amount' => 500, 'event_key' => $key])->assertRedirect();
        $this->postEntry(['entry_type' => 'salary', 'kind' => 'paid', 'amount' => 500, 'event_key' => $key])->assertRedirect();

        $this->assertSame(1, StaffLedgerEntry::forCompany($this->company->id)->count());
        $this->assertSame(1, FinancialTransaction::forCompany($this->company->id)->where('source_type', 'staff')->count());
    }

    public function test_reversal_restores_the_balance_and_reverses_cash(): void
    {
        $this->postEntry(['entry_type' => 'salary', 'kind' => 'earned', 'amount' => 1000])->assertRedirect();
        $this->postEntry(['entry_type' => 'salary', 'kind' => 'paid', 'amount' => 1000])->assertRedirect();

        $payment = StaffLedgerEntry::forCompany($this->company->id)->where('kind', 'paid')->firstOrFail();

        $this->actingInCompany($this->admin, $this->company)
            ->post("/staff/{$this->staff->id}/entries/{$payment->id}/reverse", ['reason' => 'wrong amount'])
            ->assertRedirect();

        $summary = app(StaffLedgerService::class)->summary($this->staff->fresh());

        $this->assertSame(1000.0, $summary['balance']);
        $this->assertNotNull(
            FinancialTransaction::forCompany($this->company->id)
                ->find($payment->financial_transaction_id)?->reversed_at
        );
    }

    public function test_another_company_cannot_read_or_post_to_staff(): void
    {
        $companyB = $this->company($this->company->organization, 'STL-B');
        $adminB = $this->user();
        $this->member($adminB, $companyB, CompanyRole::Admin);

        $this->actingInCompany($adminB, $companyB)
            ->get("/staff/{$this->staff->id}")
            ->assertNotFound();

        $this->actingInCompany($adminB, $companyB)
            ->post("/staff/{$this->staff->id}/entries", [
                'entry_type' => 'salary', 'kind' => 'earned', 'amount' => 100,
            ])
            ->assertNotFound();

        $this->assertSame(0, StaffLedgerEntry::forCompany($companyB->id)->count());
    }

    private function postEntry(array $data): \Illuminate\Testing\TestResponse
    {
        $data['event_key'] ??= (string) Str::uuid();
        // Earned entries now require a purpose; the assertions stay the same.
        $data['description'] ??= 'Test entry';

        return $this->actingInCompany($this->admin, $this->company)
            ->post("/staff/{$this->staff->id}/entries", $data);
    }
}
