<?php

namespace Tests\Feature\Reports;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\CommissionCalculation;
use App\Models\CommissionAdjustment;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class EmployeeReportingTest extends CompanyTestCase
{
    public function test_sales_report_supports_employee_filters_and_performance_grouping(): void
    {
        [$company, $admin, $salesmanA, $salesmanB] = $this->scenario();

        $this->sale($company, 'RPT-1', 100, $salesmanA->id, $salesmanB->id, $salesmanA->username);
        $this->sale($company, 'RPT-2', 200, $salesmanA->id, $salesmanA->id, $salesmanA->username);
        $this->sale($company, 'RPT-3', 300, $salesmanB->id, $salesmanA->id, $salesmanB->username);
        $this->sale($company, 'RPT-4', 50, null, null, 'legacy');

        $this->actingInCompany($admin, $company)
            ->get('/reports/sales?date_from=2026-01-01&date_to=2026-01-31')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('reports/SalesReport')
                ->has('report.sales', 4)
                ->has('employee_performance', 3)
                ->where('report.summary.total_sales', 4)
                ->where('report.summary.gross_sales', 650));

        $this->actingInCompany($admin, $company)
            ->get('/reports/sales?date_from=2026-01-01&date_to=2026-01-31&salesman_id=' . $salesmanA->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('report.sales', 2)
                ->where('report.summary.gross_sales', 300)
                ->has('employee_performance', 1)
                ->where('employee_performance.0.employee', $salesmanA->name));

        $this->actingInCompany($admin, $company)
            ->get('/reports/sales?date_from=2026-01-01&date_to=2026-01-31&cashier_id=' . $salesmanB->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('report.sales', 1)
                ->where('report.sales.0.invoice_number', 'RPT-1'));

        $this->actingInCompany($admin, $company)
            ->get('/reports/sales?date_from=2026-01-01&date_to=2026-01-31&user_id=' . $salesmanB->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('report.sales', 2)
                ->where('report.summary.gross_sales', 400));
    }

    public function test_sales_report_respects_own_sales_visibility(): void
    {
        [$company, , $salesmanA, $salesmanB] = $this->scenario();

        $this->sale($company, 'OWN-1', 100, $salesmanA->id, $salesmanA->id, $salesmanA->username);
        $this->sale($company, 'OWN-2', 200, $salesmanB->id, $salesmanB->id, $salesmanB->username);

        $this->override($salesmanA, $company, ['reports.view' => true]);

        $this->actingInCompany($salesmanA, $company)
            ->get('/reports/sales?date_from=2026-01-01&date_to=2026-01-31')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('report.sales', 1)
                ->where('report.sales.0.invoice_number', 'OWN-1')
                ->where('report.summary.gross_sales', 100)
                ->has('employee_performance', 1));
    }

    public function test_sales_export_uses_the_selected_employee_filter(): void
    {
        [$company, $admin, $salesmanA] = $this->scenario();

        $this->sale($company, 'EXP-A', 100, $salesmanA->id, $salesmanA->id, $salesmanA->username);
        $this->sale($company, 'EXP-B', 200, null, null, 'legacy');

        $response = $this->actingInCompany($admin, $company)
            ->get('/reports/sales/export/csv?date_from=2026-01-01&date_to=2026-01-31&salesman_id=' . $salesmanA->id)
            ->assertOk();

        $content = $response->streamedContent();

        $this->assertStringContainsString('EXP-A', $content);
        $this->assertStringNotContainsString('EXP-B', $content);
        $this->assertStringContainsString('Salesman', $content);
    }

    public function test_commission_history_summary_distinguishes_earned_approved_and_paid(): void
    {
        [$company, $admin, $salesmanA] = $this->scenario();

        CommissionCalculation::create([
            'company_id' => $company->id,
            'user_id' => $salesmanA->id,
            'period_start' => '2026-01-01',
            'period_end' => '2026-01-31',
            'status' => 'draft',
            'total_base' => 1000,
            'total_commission' => 50,
            'calculated_at' => now(),
            'created_by' => $admin->id,
        ]);

        CommissionCalculation::create([
            'company_id' => $company->id,
            'user_id' => $salesmanA->id,
            'period_start' => '2026-02-01',
            'period_end' => '2026-02-28',
            'status' => 'approved',
            'total_base' => 2000,
            'total_commission' => 100,
            'calculated_at' => now(),
            'approved_at' => now(),
            'created_by' => $admin->id,
        ]);

        CommissionCalculation::create([
            'company_id' => $company->id,
            'user_id' => $salesmanA->id,
            'period_start' => '2026-03-01',
            'period_end' => '2026-03-31',
            'status' => 'paid',
            'total_base' => 3000,
            'total_commission' => 150,
            'paid_amount' => 150,
            'calculated_at' => now(),
            'approved_at' => now(),
            'paid_at' => now(),
            'created_by' => $admin->id,
        ]);

        $this->actingInCompany($admin, $company)
            ->get('/company/commissions')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.earned', 300)
                ->where('summary.approved', 250)
                ->where('summary.paid', 150)
                ->where('summary.outstanding', 100));

        $this->actingInCompany($admin, $company)
            ->get('/company/commissions?status=paid')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('calculations', 1)
                ->where('calculations.0.status', 'paid'));
    }

    public function test_employee_performance_nets_returns_against_sales(): void
    {
        [$company, $admin, $salesmanA] = $this->scenario();
        $saleId = $this->sale($company, 'RET-1', 100, $salesmanA->id, $salesmanA->id, $salesmanA->username);

        DB::table('returns')->insert([
            'company_id' => $company->id,
            'return_number' => 'RET-1',
            'type' => 'SALE',
            'reference_type' => 'sale',
            'reference_id' => $saleId,
            'return_date' => '2026-01-20',
            'status' => 'completed',
            'subtotal' => 20,
            'grand_total' => 20,
            'created_by' => $admin->username,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->actingInCompany($admin, $company)
            ->get('/reports/sales?date_from=2026-01-01&date_to=2026-01-31')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('report.summary.gross_sales', 100)
                ->where('report.summary.total_returns', 20)
                ->where('report.summary.net_sales', 80)
                ->where('employee_performance.0.returns', 20)
                ->where('employee_performance.0.net_sales', 80));
    }

    public function test_commission_summary_includes_adjustments_and_excludes_voids(): void
    {
        [$company, $admin, $salesmanA] = $this->scenario();

        $approved = CommissionCalculation::create([
            'company_id' => $company->id,
            'user_id' => $salesmanA->id,
            'period_start' => '2026-02-01',
            'period_end' => '2026-02-28',
            'status' => 'approved',
            'total_base' => 2000,
            'total_commission' => 100,
            'calculated_at' => now(),
            'approved_at' => now(),
            'created_by' => $admin->id,
        ]);

        CommissionAdjustment::create([
            'calculation_id' => $approved->id,
            'amount' => -10,
            'reason' => 'Return adjustment',
            'created_by' => $admin->id,
        ]);

        CommissionCalculation::create([
            'company_id' => $company->id,
            'user_id' => $salesmanA->id,
            'period_start' => '2026-03-01',
            'period_end' => '2026-03-31',
            'status' => 'void',
            'total_base' => 500,
            'total_commission' => 50,
            'calculated_at' => now(),
            'created_by' => $admin->id,
        ]);

        $this->actingInCompany($admin, $company)
            ->get('/company/commissions')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.earned', 90)
                ->where('summary.approved', 90)
                ->where('summary.paid', 0)
                ->where('summary.outstanding', 90)
                ->where('calculations.1.adjustments', -10));
    }

    public function test_payment_list_filters_by_collector_and_method(): void
    {
        [$company, $admin, $salesmanA, $salesmanB] = $this->scenario();

        $this->payment($company, 'PAY-A', 100, $salesmanA->id, 'cash');
        $this->payment($company, 'PAY-B', 200, $salesmanB->id, 'card');
        $this->payment($company, 'PAY-C', 300, $salesmanB->id, 'cash');

        $this->actingInCompany($admin, $company)
            ->get('/payments?collected_by=' . $salesmanB->id . '&method=cash')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('payments', 1)
                ->where('payments.0.reference', 'PAY-C')
                ->where('filters.collected_by', $salesmanB->id)
                ->where('filters.method', 'cash'));
    }

    private function scenario(): array
    {
        $organization = $this->organization('RPT');
        $company = $this->company($organization, 'RPTCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $salesmanA = $this->user('salesman');
        $this->member($salesmanA, $company, CompanyRole::Salesman);
        $salesmanB = $this->user('salesman');
        $this->member($salesmanB, $company, CompanyRole::Salesman);

        return [$company, $admin, $salesmanA, $salesmanB];
    }

    private function sale($company, string $invoice, float $total, ?int $salesmanId, ?int $cashierId, string $createdBy): int
    {
        return DB::table('sales')->insertGetId([
            'company_id' => $company->id,
            'salesman_id' => $salesmanId,
            'cashier_id' => $cashierId,
            'invoice_number' => $invoice,
            'source' => 'pos',
            'date' => '2026-01-15',
            'subtotal' => $total,
            'grand_total' => $total,
            'amount_paid' => $total,
            'outstanding_balance' => 0,
            'payment_status' => 'paid',
            'created_by' => $createdBy,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function payment($company, string $reference, float $amount, int $collectedById, string $method): void
    {
        DB::table('financial_transactions')->insert([
            'company_id' => $company->id,
            'direction' => 'in',
            'type' => 'collection',
            'date' => '2026-01-15',
            'amount' => $amount,
            'method' => $method,
            'reference' => $reference,
            'description' => 'Test collection',
            'collected_by_id' => $collectedById,
            'created_by' => 'admin',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function override(User $user, $company, array $overrides): void
    {
        DB::table('company_user')
            ->where('company_id', $company->id)
            ->where('user_id', $user->id)
            ->update(['permission_overrides' => json_encode($overrides)]);
    }
}
