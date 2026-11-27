<?php

namespace Tests\Feature\Commission;

use App\Domains\Commission\Services\CommissionAccountingService;
use App\Domains\Commission\Services\CommissionService;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Reports\DTOs\ReportFilters;
use App\Domains\Reports\Services\FinancialReportService;
use App\Models\CommissionAdjustment;
use App\Models\CommissionCalculation;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class CommissionTest extends CompanyTestCase
{
    private function service(): CommissionService
    {
        return app(CommissionService::class);
    }

    private function sale($company, $employee, string $date, float $grand, float $returned = 0): int
    {
        return DB::table('sales')->insertGetId([
            'company_id' => $company->id,
            'salesman_id' => $employee->id,
            'cashier_id' => $employee->id,
            'invoice_number' => 'INV-' . uniqid(),
            'source' => 'pos',
            'date' => $date,
            'grand_total' => $grand,
            'return_total' => $returned,
            'payment_status' => 'paid',
            'created_by' => $employee->username,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function rule($company, $employee, string $type, float $rate, string $start, ?string $end = null)
    {
        return $this->service()->createRule($company, [
            'user_id' => $employee->id,
            'rate_type' => $type,
            'rate' => $rate,
            'starts_on' => $start,
            'ends_on' => $end,
        ], $this->user());
    }

    private function context(): array
    {
        $organization = $this->organization('COM' . uniqid());
        $company = $this->company($organization, 'COM' . uniqid());
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $employee = $this->user('salesman');
        $this->member($employee, $company, CompanyRole::Salesman);

        return [$company, $admin, $employee];
    }

    public function test_percentage_commission_preview_save_and_payout(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01', '2026-01-31');
        $this->sale($company, $employee, '2026-01-05', 1000);
        $this->sale($company, $employee, '2026-01-20', 1000);

        $preview = $this->service()->preview($company, $employee->id, '2026-01-01', '2026-01-31');
        $this->assertSame(2000.0, $preview['total_base']);
        $this->assertSame(200.0, $preview['total_commission']);

        $calc = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
        $this->assertSame('draft', $calc->status);
        $this->assertSame(200.0, (float) $calc->total_commission);
        $this->assertCount(2, $calc->entries);

        // Duplicate allocation is prevented.
        try {
            $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
            $this->fail('Expected duplicate allocation to be rejected.');
        } catch (ValidationException) {
            // expected
        }

        $this->service()->approve($calc, $admin);
        $this->assertSame('approved', $calc->fresh()->status);

        $paid = $this->service()->markPaid($calc, $admin, 'PAY-1');
        $this->assertSame('paid', $paid->status);
        $this->assertSame(200.0, (float) $paid->paid_amount);
    }

    public function test_fixed_commission_per_sale(): void
    {
        [$company, , $employee] = $this->context();
        $this->rule($company, $employee, 'fixed', 50, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);
        $this->sale($company, $employee, '2026-01-06', 10);

        $preview = $this->service()->preview($company, $employee->id, '2026-01-01', '2026-01-31');
        $this->assertSame(100.0, $preview['total_commission']);
    }

    public function test_commission_is_date_aware_per_sale(): void
    {
        [$company, , $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01', '2026-01-10');
        $this->rule($company, $employee, 'percentage', 20, '2026-01-11', '2026-01-31');
        $this->sale($company, $employee, '2026-01-05', 1000);
        $this->sale($company, $employee, '2026-01-20', 1000);

        $preview = $this->service()->preview($company, $employee->id, '2026-01-01', '2026-01-31');
        $this->assertSame(300.0, $preview['total_commission']);
    }

    public function test_overlapping_rules_are_rejected(): void
    {
        [$company, , $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01', '2026-01-31');

        $this->expectException(ValidationException::class);
        $this->rule($company, $employee, 'percentage', 20, '2026-01-15', '2026-02-15');
    }

    public function test_commission_is_net_of_returns(): void
    {
        [$company, , $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000, 400);

        $preview = $this->service()->preview($company, $employee->id, '2026-01-01', '2026-01-31');
        $this->assertSame(600.0, $preview['total_base']);
        $this->assertSame(60.0, $preview['total_commission']);
    }

    public function test_paid_calculation_is_immutable_but_adjustable(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);

        $calc = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
        $this->service()->approve($calc, $admin);
        $this->service()->markPaid($calc, $admin, 'PAY-2');

        $this->expectException(ValidationException::class);
        $this->service()->void($calc, $admin);
    }

    public function test_adjustment_is_recorded_on_a_paid_calculation_and_not_duplicated(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);

        $calc = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
        $this->service()->approve($calc, $admin);
        $this->service()->markPaid($calc, $admin);

        $saleId = DB::table('sales')->where('company_id', $company->id)->value('id');
        $this->service()->adjust($calc, (int) $saleId, -10, 'Return', $admin);

        $this->assertDatabaseHas('commission_adjustments', ['calculation_id' => $calc->id, 'amount' => -10]);

        $this->expectException(ValidationException::class);
        $this->service()->adjust($calc, (int) $saleId, -10, 'Return', $admin);
    }

    public function test_commission_is_company_isolated(): void
    {
        [$companyA, , $employeeA] = $this->context();
        $this->rule($companyA, $employeeA, 'percentage', 10, '2026-01-01');
        $this->sale($companyA, $employeeA, '2026-01-05', 1000);

        $organizationB = $this->organization('COMB' . uniqid());
        $companyB = $this->company($organizationB, 'COMB' . uniqid());
        $employeeB = $this->user('salesman');
        $this->member($employeeB, $companyB, CompanyRole::Salesman);

        $preview = $this->service()->preview($companyB, $employeeB->id, '2026-01-01', '2026-01-31');
        $this->assertSame(0.0, $preview['total_commission']);
        $this->assertSame(0, CommissionCalculation::forCompany($companyB->id)->count());
    }

    public function test_saving_without_an_applicable_rule_is_rejected(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->sale($company, $employee, '2026-01-05', 1000);

        $this->expectException(ValidationException::class);
        $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
    }

    public function test_commission_can_be_disabled_by_company_setting(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);

        app(\App\Domains\Settings\Services\CompanySettingService::class)->update($company, [
            'commission' => ['enabled' => false, 'approval_required' => true],
        ]);

        $preview = $this->service()->preview($company, $employee->id, '2026-01-01', '2026-01-31');
        $this->assertSame(0.0, $preview['total_commission']);
        $this->assertTrue(collect($preview['rows'])->every(fn ($row) => $row['eligible'] === false));

        $this->expectException(ValidationException::class);
        $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
    }

    public function test_saved_calculation_is_approved_when_approval_is_disabled(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);

        app(\App\Domains\Settings\Services\CompanySettingService::class)->update($company, [
            'commission' => ['enabled' => true, 'approval_required' => false],
        ]);

        $calc = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);

        $this->assertSame('approved', $calc->fresh()->status);
        $this->assertNotNull($calc->fresh()->approved_at);
    }

    public function test_adjustment_rejects_a_sale_from_another_company(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);
        $calc = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);

        $organizationB = $this->organization('COMB' . uniqid());
        $companyB = $this->company($organizationB, 'COMB' . uniqid());
        $employeeB = $this->user('salesman');
        $this->member($employeeB, $companyB, CompanyRole::Salesman);
        $foreignSaleId = $this->sale($companyB, $employeeB, '2026-01-05', 500);

        $this->expectException(ValidationException::class);
        $this->service()->adjust($calc, (int) $foreignSaleId, -5, 'Return', $admin);
    }

    public function test_a_void_calculation_cannot_be_adjusted(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);
        $calc = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
        $this->service()->void($calc, $admin);

        $this->expectException(ValidationException::class);
        $this->service()->adjust($calc, null, -5, 'Return', $admin);
    }

    public function test_salesman_sees_only_their_own_commission(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);
        $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);

        $other = $this->user('salesman');
        $this->member($other, $company, CompanyRole::Salesman);

        $this->actingInCompany($employee, $company)
            ->get('/company/commissions/mine')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->has('calculations', 1));

        $this->actingInCompany($other, $company)
            ->get('/company/commissions/mine')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->has('calculations', 0));
    }

    public function test_payout_creates_exactly_one_financial_transaction(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);

        $calc = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
        $this->service()->approve($calc, $admin);
        $this->service()->markPaid($calc, $admin, 'PAY-3', 'cash');

        $this->assertSame(1, DB::table('financial_transactions')
            ->where('source_type', 'commission')
            ->where('source_id', $calc->id)
            ->count());

        $this->assertDatabaseHas('financial_transactions', [
            'source_type' => 'commission',
            'source_id' => $calc->id,
            'type' => 'payout',
            'direction' => 'out',
            'amount' => 100,
        ]);
        $this->assertSame(0, DB::table('expenses')->count());

        // Paying twice must be rejected and must not create a second transaction.
        try {
            $this->service()->markPaid($calc, $admin);
            $this->fail('Expected a second payout to be rejected.');
        } catch (ValidationException) {
            // expected
        }

        $this->assertSame(1, DB::table('financial_transactions')
            ->where('source_type', 'commission')
            ->where('source_id', $calc->id)
            ->count());
    }

    public function test_commission_expense_is_recognized_on_approval_not_draft(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, now()->toDateString(), 1000);

        $calc = $this->service()->save($company, $employee->id, now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString(), $admin);
        $accounting = app(CommissionAccountingService::class);
        $range = [now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString()];

        $this->assertSame(0.0, $accounting->expenseBetween($company->id, ...$range));
        $this->service()->approve($calc, $admin);

        $this->assertSame(100.0, $accounting->expenseBetween($company->id, ...$range));
        $this->assertSame(100.0, $accounting->payableAsOf($company->id, now()->toDateString()));
    }

    public function test_payout_uses_net_adjustments_and_settles_them_once(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $saleId = $this->sale($company, $employee, '2026-01-05', 1000);
        $calc = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
        $this->service()->approve($calc, $admin);
        $this->service()->adjust($calc, $saleId, -10, 'Return', $admin);

        $paid = $this->service()->markPaid($calc, $admin, 'PAY-NET');

        $this->assertSame(90.0, (float) $paid->paid_amount);
        $this->assertSame(0.0, app(CommissionAccountingService::class)
            ->payableAsOf($company->id, now()->toDateString()));
        $this->assertDatabaseHas('financial_transactions', [
            'source_type' => 'commission',
            'source_id' => $calc->id,
            'amount' => 90,
        ]);
        $this->assertNotNull(CommissionAdjustment::first()->settled_at);
        $this->assertSame(1, DB::table('financial_transactions')->where('source_type', 'commission')->count());

        $this->expectException(ValidationException::class);
        $this->service()->markPaid($calc, $admin);
    }

    public function test_negative_carry_pays_zero_and_partially_settles(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $saleId = $this->sale($company, $employee, '2026-01-05', 100);
        $calc = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
        $this->service()->approve($calc, $admin);
        $this->service()->adjust($calc, $saleId, -20, 'Recovery', $admin);

        $paid = $this->service()->markPaid($calc, $admin);

        $this->assertSame('paid', $paid->status);
        $this->assertSame(0.0, (float) $paid->paid_amount);
        $this->assertSame(0, DB::table('financial_transactions')->where('source_type', 'commission')->count());

        $adjustment = CommissionAdjustment::first();
        $this->assertSame(-10.0, (float) $adjustment->settled_amount);
        $this->assertSame(-10.0, $adjustment->remainingAmount());
        $this->assertNull($adjustment->settled_at);

        $this->sale($company, $employee, '2026-02-05', 100);
        $next = $this->service()->save($company, $employee->id, '2026-02-01', '2026-02-28', $admin);
        $this->service()->approve($next, $admin);
        $nextPaid = $this->service()->markPaid($next, $admin);

        $this->assertSame(0.0, (float) $nextPaid->paid_amount);
        $this->assertSame(-20.0, (float) $adjustment->fresh()->settled_amount);
        $this->assertNotNull($adjustment->fresh()->settled_at);
    }

    public function test_duplicate_finalization_is_rejected_and_a_draft_can_be_superseded(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);

        $original = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);

        try {
            $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
            $this->fail('Expected duplicate finalization to be rejected.');
        } catch (ValidationException) {
            // expected
        }

        $replacement = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin, $original->id);

        $this->assertSame('void', $original->fresh()->status);
        $this->assertSame($original->id, $replacement->supersedes_id);
        $this->assertSame('draft', $replacement->status);
    }

    public function test_live_overview_is_read_only_and_includes_unfinalized_sales(): void
    {
        [$company, , $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);

        $live = $this->service()->liveOverview($company, $employee->id, '2026-01-01', '2026-01-31');

        $this->assertSame(100.0, $live['total_commission']);
        $this->assertSame(0, CommissionCalculation::forCompany($company->id)->count());
        $this->assertSame(0, CommissionAdjustment::count());
    }

    public function test_return_correction_is_recorded_once_and_carries_to_a_later_payout(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $saleId = $this->sale($company, $employee, '2026-01-05', 1000);
        $calc = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
        $this->service()->approve($calc, $admin);
        $this->service()->markPaid($calc, $admin);

        $sale = \App\Models\Sale::findOrFail($saleId);
        $sale->forceFill(['return_total' => 400])->save();

        $this->service()->syncSaleCommission($sale, 'return:99:completed');
        $this->service()->syncSaleCommission($sale, 'return:99:completed');

        $this->assertSame(1, CommissionAdjustment::where('calculation_id', $calc->id)->count());
        $this->assertSame(-40.0, (float) CommissionAdjustment::first()->amount);
        $this->assertNull(CommissionAdjustment::first()->settled_at);
        $this->assertSame(100.0, (float) $calc->fresh()->paid_amount);
    }

    public function test_history_page_exposes_live_overview_without_creating_records(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, now()->toDateString(), 1000);

        $this->actingInCompany($admin, $company)
            ->get('/company/commissions')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('live.employees', 2)
                ->has('summary.live'));

        $this->assertSame(0, CommissionCalculation::forCompany($company->id)->count());
    }

    public function test_after_payout_adjustment_is_carried_to_the_next_payout_once(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $saleId = $this->sale($company, $employee, '2026-01-05', 1000);
        $first = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
        $this->service()->approve($first, $admin);
        $this->service()->markPaid($first, $admin);
        $this->service()->adjust($first, $saleId, -40, 'Return after payout', $admin);

        $this->sale($company, $employee, '2026-02-05', 1000);
        $second = $this->service()->save($company, $employee->id, '2026-02-01', '2026-02-28', $admin);
        $this->service()->approve($second, $admin);
        $paid = $this->service()->markPaid($second, $admin);

        $this->assertSame(60.0, (float) $paid->paid_amount);
        $this->assertSame(2, DB::table('financial_transactions')->where('source_type', 'commission')->count());
        $this->assertNotNull(CommissionAdjustment::first()->settled_at);
        $this->assertSame($second->id, CommissionAdjustment::first()->settled_with_calculation_id);
    }

    public function test_positive_adjustment_increases_payout_and_settles(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $saleId = $this->sale($company, $employee, '2026-01-05', 1000);
        $calc = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);
        $this->service()->approve($calc, $admin);
        $this->service()->adjust($calc, $saleId, 10, 'Bonus', $admin);

        $paid = $this->service()->markPaid($calc, $admin);

        $this->assertSame(110.0, (float) $paid->paid_amount);
        $this->assertSame(10.0, (float) CommissionAdjustment::first()->settled_amount);
        $this->assertNotNull(CommissionAdjustment::first()->settled_at);
        $this->assertDatabaseHas('financial_transactions', [
            'source_type' => 'commission',
            'source_id' => $calc->id,
            'amount' => 110,
        ]);
    }

    public function test_adjustment_is_recognized_only_after_approval(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $saleId = $this->sale($company, $employee, now()->toDateString(), 1000);
        $calc = $this->service()->save($company, $employee->id, now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString(), $admin);
        $this->service()->adjust($calc, $saleId, -10, 'Draft adjustment', $admin);

        $accounting = app(CommissionAccountingService::class);
        $from = now()->startOfMonth()->toDateString();
        $to = now()->endOfMonth()->toDateString();

        $this->assertSame(0.0, $accounting->expenseBetween($company->id, $from, $to));
        $this->assertNull(CommissionAdjustment::first()->recognized_at);

        $this->service()->approve($calc, $admin);

        $this->assertSame(90.0, $accounting->expenseBetween($company->id, $from, $to));
        $this->assertNotNull(CommissionAdjustment::first()->recognized_at);
    }

    public function test_soft_deleted_employee_keeps_historical_identity(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);
        $calc = $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);

        $employee->delete();

        $this->assertSame($employee->name, $calc->fresh()->user?->name);
    }

    public function test_hard_delete_of_employee_with_commission_history_is_blocked(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, '2026-01-05', 1000);
        $this->service()->save($company, $employee->id, '2026-01-01', '2026-01-31', $admin);

        $this->expectException(\RuntimeException::class);
        $employee->forceDelete();
    }

    public function test_financial_reports_use_accrued_commission_once(): void
    {
        [$company, $admin, $employee] = $this->context();
        $this->rule($company, $employee, 'percentage', 10, '2026-01-01');
        $this->sale($company, $employee, now()->toDateString(), 1000);
        $calc = $this->service()->save($company, $employee->id, now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString(), $admin);
        $this->service()->approve($calc, $admin);

        $this->actingInCompany($admin, $company);
        app(\App\Domains\Company\CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $report = app(FinancialReportService::class)->overview(new ReportFilters(
            dateFrom: now()->startOfMonth()->toDateString(),
            dateTo: now()->endOfMonth()->toDateString(),
        ));

        $this->assertSame(100.0, (float) $report['summary']['commission_expense']);
        $this->assertSame(100.0, (float) $report['summary']['commission_payable']);
        $this->assertSame(100.0, (float) $report['expenses']['commission_expense']);

        $sheet = app(FinancialReportService::class)->balanceSheet(new ReportFilters(
            dateFrom: now()->startOfMonth()->toDateString(),
            dateTo: now()->endOfMonth()->toDateString(),
        ));

        $this->assertSame(100.0, (float) $sheet['liabilities']['commission_payable']);
    }
}
