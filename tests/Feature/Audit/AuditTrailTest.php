<?php

namespace Tests\Feature\Audit;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Expenses\Services\ExpenseService;
use App\Domains\Ledger\CashLedgerService;
use App\Models\AuditLog;
use App\Models\Company;
use App\Models\ExpenseCategory;
use App\Models\FinancialTransaction;
use App\Models\Sale;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class AuditTrailTest extends CompanyTestCase
{
    private Company $company;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->company = $this->company($this->organization('AUD'), 'AUD-A');
        $this->admin = $this->user();
        $this->member($this->admin, $this->company, CompanyRole::Admin);
        app(CompanyContext::class)->set($this->company, collect([$this->company]), CompanyRole::Admin);
        $this->actingAs($this->admin);
    }

    public function test_a_discounted_sale_is_recorded_with_old_and_new_values(): void
    {
        Sale::create([
            'company_id' => $this->company->id,
            'invoice_number' => 'INV-AUD-1',
            'date' => now()->toDateString(),
            'customer_name' => 'Walk-in',
            'subtotal' => 1000,
            'discount' => 100,
            'grand_total' => 900,
            'amount_paid' => 900,
            'outstanding_balance' => 0,
            'payment_status' => 'paid',
            'created_by' => 'test',
        ]);

        $log = AuditLog::where('event', 'sale.discount_or_credit')->firstOrFail();

        $this->assertSame($this->company->id, $log->company_id);
        $this->assertSame(100.0, (float) $log->changes['discount']['new']);
        $this->assertNotNull($log->request_id);
    }

    public function test_cash_postings_are_audited_but_invoice_memos_are_not(): void
    {
        $ledger = app(CashLedgerService::class);

        $ledger->record([
            'company_id' => $this->company->id, 'direction' => 'in', 'type' => 'collection',
            'date' => now()->toDateString(), 'amount' => 250, 'method' => 'cash',
            'reference' => 'RCPT-AUD', 'event_key' => 'test:audit:cash', 'created_by' => 'test',
        ]);

        $ledger->record([
            'company_id' => $this->company->id, 'direction' => 'in', 'type' => 'invoice',
            'date' => now()->toDateString(), 'amount' => 1000, 'method' => 'cash',
            'reference' => 'INV-AUD-MEMO', 'event_key' => 'test:audit:memo', 'created_by' => 'test',
        ]);

        $this->assertSame(1, AuditLog::where('event', 'financial.posted')->count());
        $this->assertSame(250.0, (float) AuditLog::where('event', 'financial.posted')->first()->changes['amount']['new']);
    }

    public function test_a_reversal_records_the_old_and_new_state(): void
    {
        $transaction = FinancialTransaction::create([
            'company_id' => $this->company->id, 'direction' => 'in', 'type' => 'collection',
            'date' => now()->toDateString(), 'amount' => 500, 'method' => 'cash',
            'reference' => 'RCPT-REV', 'event_key' => 'test:audit:reverse', 'created_by' => 'test',
        ]);

        app(CashLedgerService::class)->reverse($transaction, 'wrong entry');

        $log = AuditLog::where('event', 'financial_transaction.updated')
            ->where('auditable_id', $transaction->id)
            ->firstOrFail();

        $this->assertNull($log->changes['reversed_at']['old']);
        $this->assertNotNull($log->changes['reversed_at']['new']);
    }

    public function test_an_expense_amount_change_records_old_and_new(): void
    {
        $category = ExpenseCategory::create([
            'name' => 'Audit Rent', 'description' => '', 'color' => '#123456',
            'icon' => 'Wallet', 'active' => true,
        ]);

        $service = app(ExpenseService::class);
        $expense = $service->create([
            'category_id' => $category->id, 'amount' => 1000,
            'payment_method' => 'cash', 'date' => now()->toDateString(),
        ], 'Tester');

        $service->update($expense->id, [
            'category_id' => $category->id, 'amount' => 1200,
            'payment_method' => 'cash', 'date' => now()->toDateString(),
        ], 'Tester');

        $log = AuditLog::where('event', 'expense.updated')->where('auditable_id', $expense->id)->firstOrFail();

        $this->assertSame(1000.0, (float) $log->changes['amount']['old']);
        $this->assertSame(1200.0, (float) $log->changes['amount']['new']);
    }

    public function test_the_company_audit_page_is_company_scoped_and_authorized(): void
    {
        $otherCompany = $this->company($this->company->organization, 'AUD-B');

        AuditLog::create([
            'user_id' => $this->admin->id, 'company_id' => $this->company->id,
            'event' => 'sale.updated', 'auditable_type' => Sale::class, 'auditable_id' => 1,
            'description' => 'Mine', 'created_at' => now(),
        ]);
        AuditLog::create([
            'user_id' => $this->admin->id, 'company_id' => $otherCompany->id,
            'event' => 'sale.updated', 'auditable_type' => Sale::class, 'auditable_id' => 2,
            'description' => 'Other company', 'created_at' => now(),
        ]);

        $this->actingInCompany($this->admin, $this->company)
            ->get('/company/audit')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('logs', 1)
                ->where('logs.0.description', 'Mine'));

        $salesman = $this->user('salesman');
        $this->member($salesman, $this->company, CompanyRole::Salesman);

        $this->actingInCompany($salesman, $this->company)
            ->get('/company/audit')
            ->assertForbidden();
    }
}
