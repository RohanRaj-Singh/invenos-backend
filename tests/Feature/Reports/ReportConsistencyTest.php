<?php

namespace Tests\Feature\Reports;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Ledger\CashLedgerService;
use App\Domains\Reports\DTOs\ReportFilters;
use App\Domains\Reports\Services\DashboardReportService;
use App\Domains\Reports\Services\DayBookReportService;
use App\Domains\Reports\Services\FinancialReportService;
use App\Domains\Reports\Services\InventoryReportService;
use App\Domains\Reports\Services\SalesReportService;
use App\Models\Company;
use App\Models\CompanyProductStock;
use App\Models\Contact;
use App\Models\FinancialTransaction;
use App\Models\InventoryTransaction;
use App\Models\Product;
use App\Models\PurchaseBill;
use App\Models\ReturnModel;
use App\Models\Sale;
use App\Models\User;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Phase 2 regression coverage: one calculation rule per report family.
 */
class ReportConsistencyTest extends CompanyTestCase
{
    private Company $company;

    protected function setUp(): void
    {
        parent::setUp();

        $this->company = $this->company($this->organization('RPT'), 'RPT-A');
        app(CompanyContext::class)->set($this->company, collect([$this->company]), CompanyRole::Admin);
    }

    public function test_legacy_return_documents_are_not_double_counted(): void
    {
        $customer = $this->contact('customer');

        $this->sale('INV-RPT-1', 1000, $customer);
        // A legacy return is a credit document, not another sale.
        $this->sale('RET-RPT-1', 300, $customer);

        $invoice = Sale::where('invoice_number', 'INV-RPT-1')->firstOrFail();
        ReturnModel::create([
            'company_id' => $this->company->id,
            'return_number' => 'SR-RPT-1',
            'type' => 'SALE',
            'reference_type' => 'sale',
            'reference_id' => $invoice->id,
            'contact_id' => $customer->id,
            'return_date' => now()->toDateString(),
            'status' => 'completed',
            'subtotal' => 200,
            'grand_total' => 200,
        ]);

        $filters = new ReportFilters(
            dateFrom: now()->subDay()->toDateString(),
            dateTo: now()->addDay()->toDateString(),
        );

        $register = app(SalesReportService::class)->register($filters);

        $this->assertSame(1000.0, (float) $register['summary']['gross_sales']);
        $this->assertSame(500.0, (float) $register['summary']['total_returns']);
        $this->assertSame(500.0, (float) $register['summary']['net_sales']);
    }

    public function test_profit_applies_sales_filters_and_own_sales_scope(): void
    {
        $sellerA = $this->user();
        $sellerB = $this->user();
        $this->member($sellerA, $this->company, CompanyRole::Salesman);
        $this->member($sellerB, $this->company, CompanyRole::Salesman);

        $this->sale('INV-RPT-A', 1000, null, $sellerA->id);
        $this->sale('INV-RPT-B', 500, null, $sellerB->id);

        $filters = new ReportFilters(
            dateFrom: now()->subDay()->toDateString(),
            dateTo: now()->addDay()->toDateString(),
            salesmanId: $sellerA->id,
        );

        $this->assertSame(1000.0, (float) app(SalesReportService::class)->profit($filters)['net_revenue']);

        // A salesman without sales.view_all only sees their own sales.
        app(CompanyContext::class)->set($this->company, collect([$this->company]), CompanyRole::Salesman);
        $this->actingAs($sellerB);

        $unfiltered = new ReportFilters(
            dateFrom: now()->subDay()->toDateString(),
            dateTo: now()->addDay()->toDateString(),
        );

        $this->assertSame(500.0, (float) app(SalesReportService::class)->profit($unfiltered)['net_revenue']);
    }

    public function test_day_book_money_summary_uses_cash_not_documents(): void
    {
        $original = FinancialTransaction::create([
            'company_id' => $this->company->id,
            'direction' => 'in', 'type' => 'collection', 'date' => now()->toDateString(),
            'amount' => 300, 'method' => 'cash', 'reference' => 'RCPT-1',
            'event_key' => 'test:daybook:1', 'created_by' => 'test',
        ]);
        FinancialTransaction::create([
            'company_id' => $this->company->id,
            'direction' => 'out', 'type' => 'collection', 'date' => now()->toDateString(),
            'amount' => 300, 'method' => 'cash', 'reference' => 'REV-RCPT-1',
            'reversal_of_id' => $original->id, 'event_key' => 'reversal:test:1', 'created_by' => 'test',
        ]);
        // An invoice memo is not cash and must never reach the money totals.
        FinancialTransaction::create([
            'company_id' => $this->company->id,
            'direction' => 'in', 'type' => 'invoice', 'date' => now()->toDateString(),
            'amount' => 1000, 'method' => 'cash', 'reference' => 'INV-MEMO',
            'event_key' => 'test:daybook:memo', 'created_by' => 'test',
        ]);

        $report = app(DayBookReportService::class)->generate(new ReportFilters(
            dateFrom: now()->toDateString(),
            dateTo: now()->toDateString(),
        ));

        $this->assertSame(300.0, (float) $report['closing_summary']['total_money_in']);
        $this->assertSame(300.0, (float) $report['closing_summary']['total_money_out']);

        $paymentRefs = collect($report['events'])
            ->where('category', 'Payment')
            ->pluck('ref')
            ->all();

        $this->assertNotContains('INV-MEMO', $paymentRefs);
        $this->assertContains('REV-RCPT-1', $paymentRefs);
    }

    public function test_cash_flow_labels_reversal_rows(): void
    {
        $original = FinancialTransaction::create([
            'company_id' => $this->company->id,
            'direction' => 'in', 'type' => 'collection', 'date' => now()->toDateString(),
            'amount' => 500, 'method' => 'cash', 'reference' => 'RCPT-2',
            'event_key' => 'test:cash:1', 'created_by' => 'test',
        ]);
        FinancialTransaction::create([
            'company_id' => $this->company->id,
            'direction' => 'out', 'type' => 'collection', 'date' => now()->toDateString(),
            'amount' => 500, 'method' => 'cash', 'reference' => 'REV-RCPT-2',
            'reversal_of_id' => $original->id, 'event_key' => 'reversal:test:2', 'created_by' => 'test',
        ]);

        $summary = app(CashLedgerService::class)->summary(now()->toDateString(), now()->toDateString());

        $this->assertSame(500.0, $summary['total_in']);
        $this->assertSame(500.0, $summary['total_out']);
        $this->assertSame(500.0, $summary['reversal_out']);
        $this->assertSame(0.0, $summary['reversal_in']);
        $this->assertSame(0.0, $summary['closing_balance']);
    }

    public function test_stock_report_uses_the_period_end_stock(): void
    {
        $product = Product::create([
            'name' => 'Historical Product', 'sku' => 'HIST-1', 'base_unit_id' => 'piece',
            'track_inventory' => true, 'stock_quantity' => 8, 'average_cost' => 100,
            'status' => 'in-stock', 'created_by' => 'test',
        ]);

        $balance = 0.0;

        foreach ([
            ['adjustment', 10, '2025-12-01', 'INITIAL'],
            ['sale', -5, '2026-01-10', 'SALE-1'],
            ['purchase', 3, '2026-02-05', 'PUR-1'],
        ] as [$type, $quantity, $date, $reference]) {
            $previous = $balance;
            $balance += $quantity;

            InventoryTransaction::create([
                'company_id' => $this->company->id,
                'product_id' => $product->id,
                'type' => $type,
                'quantity' => $quantity,
                'unit' => 'piece',
                'date' => $date,
                'reference' => $reference,
                'user' => 'test',
                'previous_balance' => $previous,
                'running_balance' => $balance,
            ]);
        }

        $report = app(InventoryReportService::class)->stockReport(new ReportFilters(
            dateFrom: '2026-01-01',
            dateTo: '2026-01-31',
        ));

        // Current stock is 8; 3 arrived after January, so January closed at 5.
        $this->assertSame(5.0, (float) $report['movement']['closing_stock']);
        $this->assertSame(10.0, (float) $report['movement']['opening_stock']);
        $this->assertSame(-5.0, (float) $report['movement']['net']);
    }

    public function test_balance_sheet_flags_negative_derived_capital(): void
    {
        $supplier = $this->contact('supplier');

        PurchaseBill::create([
            'company_id' => $this->company->id,
            'invoice_ref' => 'PUR-BS-1',
            'supplier_id' => $supplier->id,
            'supplier_name' => $supplier->name,
            'date' => now()->toDateString(),
            'subtotal' => 5000,
            'discount' => 0,
            'total_amount' => 5000,
            'amount_paid' => 0,
            'outstanding_balance' => 5000,
            'payment_status' => 'unpaid',
            'status' => 'received',
            'created_by' => 'test',
        ]);

        $report = app(FinancialReportService::class)->balanceSheet(new ReportFilters(
            dateFrom: now()->startOfMonth()->toDateString(),
            dateTo: now()->toDateString(),
        ));

        $this->assertLessThan(0, $report['equity']['owner_capital']);
        $this->assertTrue($report['equity']['owner_capital_derived']);
        $this->assertFalse($report['totals']['balanced']);
    }

    public function test_low_stock_count_ignores_archived_products(): void
    {
        $active = Product::create([
            'name' => 'Active Product', 'sku' => 'LS-1', 'base_unit_id' => 'piece',
            'track_inventory' => true, 'stock_quantity' => 1, 'low_stock_threshold' => 5,
            'status' => 'low-stock', 'created_by' => 'test',
        ]);
        $archived = Product::create([
            'name' => 'Archived Product', 'sku' => 'LS-2', 'base_unit_id' => 'piece',
            'track_inventory' => true, 'stock_quantity' => 1, 'low_stock_threshold' => 5,
            'status' => 'low-stock', 'created_by' => 'test',
        ]);
        $archived->forceFill(['archived_at' => now()])->save();

        foreach ([$active, $archived] as $product) {
            CompanyProductStock::updateOrCreate(
                ['company_id' => $this->company->id, 'product_id' => $product->id],
                ['stock_quantity' => 1, 'uncosted_qty' => 0, 'status' => 'low-stock'],
            );
        }

        $metrics = app(DashboardReportService::class)->forPeriod(
            now()->toDateString(),
            now()->toDateString(),
        );

        $this->assertSame(1, $metrics['low_stock_items']);
    }

    private function contact(string $role): Contact
    {
        return Contact::create([
            'company_id' => $this->company->id,
            'type' => 'person',
            'roles' => [$role],
            'name' => ucfirst($role) . ' ' . uniqid(),
            'phone' => '0300-' . random_int(1000000, 9999999),
        ]);
    }

    private function sale(string $invoice, float $total, ?Contact $customer = null, ?int $salesmanId = null): Sale
    {
        return Sale::create([
            'company_id' => $this->company->id,
            'invoice_number' => $invoice,
            'date' => now()->toDateString(),
            'customer_id' => $customer?->id,
            'customer_name' => $customer?->name ?? 'Walk-in Customer',
            'salesman_id' => $salesmanId,
            'subtotal' => $total,
            'discount' => 0,
            'grand_total' => $total,
            'amount_paid' => $total,
            'outstanding_balance' => 0,
            'payment_status' => 'paid',
            'created_by' => 'test',
        ]);
    }
}
