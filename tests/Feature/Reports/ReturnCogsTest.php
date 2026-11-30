<?php

namespace Tests\Feature\Reports;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Reports\DTOs\ReportFilters;
use App\Domains\Reports\Services\DayBookReportService;
use App\Domains\Reports\Services\FinancialReportService;
use App\Domains\Reports\Services\ReportService;
use App\Domains\Returns\DTOs\ReturnCreateData;
use App\Domains\Returns\DTOs\ReturnItemData;
use App\Domains\Returns\Services\ReturnService;
use App\Domains\Sales\DTOs\CreateSaleData;
use App\Domains\Sales\DTOs\SaleItemData;
use App\Domains\Sales\Services\SaleService;
use App\Domains\Settings\Services\CompanySettingService;
use App\Models\Contact;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Tests\Feature\Company\CompanyTestCase;

class ReturnCogsTest extends CompanyTestCase
{
    private function scenario(bool $restock = true, int $saleQty = 50): array
    {
        $organization = $this->organization('COGS');
        $company = $this->company($organization, 'COGS1');
        $admin = $this->user('salesman');
        $this->member($admin, $company, CompanyRole::Admin);
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $customer = Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'COGS Customer',
            'phone' => '0300-COGS',
        ]);

        $product = Product::create([
            'organization_id' => $organization->id,
            'company_id' => $company->id,
            'name' => 'COGS Product',
            'sku' => 'COGS-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'track_inventory' => true,
        ]);
        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 180,
            'is_default' => true,
        ]);

        app(InventoryService::class)->recordOpeningStock($product->id, 1000, 110);

        $sale = app(SaleService::class)->create(
            new CreateSaleData(
                invoiceNumber: 'COGS-SALE-' . uniqid(),
                customerId: $customer->id,
                customerName: $customer->name,
                date: now()->format('Y-m-d'),
                items: [new SaleItemData(
                    productId: $product->id,
                    productName: $product->name,
                    packagingQuantity: $saleQty,
                    baseUnitQuantity: 1,
                    baseQuantity: $saleQty,
                    unitPrice: 180,
                    total: $saleQty * 180,
                    packagingName: 'Piece',
                    discountPct: 0,
                    category: 'General',
                    sellingUnitId: $product->sellingUnits()->value('id'),
                )],
                discount: 0,
                amountPaid: $saleQty * 180,
                paymentMethod: 'cash',
                paymentStatus: 'paid',
                source: 'pos',
                notes: null,
                createdBy: 'test',
            ),
            actor: $admin,
            salesmanId: $admin->id,
        );

        return [$company, $admin, $customer, $product, $sale, $restock];
    }

    private function completeReturn(Sale $sale, Contact $customer, $product, float $qty, bool $restock): \App\Models\ReturnModel
    {
        $saleItem = $sale->items()->firstOrFail();
        $service = app(ReturnService::class);
        $return = $service->createReturn(new ReturnCreateData(
            type: 'SALE',
            referenceId: $sale->id,
            referenceType: 'sale',
            returnNumber: '',
            returnDate: now()->format('Y-m-d'),
            contactId: $customer->id,
            contactName: $customer->name,
            reasonId: null,
            reasonNote: 'COGS test',
            items: [new ReturnItemData(
                referenceItemId: (int) $saleItem->id,
                referenceItemType: 'sale_item',
                productId: $product->id,
                productName: $product->name,
                sellingUnitId: null,
                packagingName: 'Piece',
                quantity: $qty,
                baseQuantity: $qty,
                unitPrice: 180,
                total: $qty * 180,
                reasonId: null,
                notes: null,
                restock: $restock,
            )],
            subtotal: $qty * 180,
            discount: 0,
            grandTotal: $qty * 180,
            refundAmount: $qty * 180,
            refundMethod: 'cash',
            notes: null,
            createdBy: 'test',
        ));
        $service->completeReturn($return->id);

        return $return->fresh();
    }

    private function profit(): array
    {
        return app(ReportService::class)->getProfitReport(
            now()->format('Y-m-d'),
            now()->format('Y-m-d'),
        );
    }

    public function test_partial_saleable_return_reverses_returned_cogs_only(): void
    {
        [$company, $admin, $customer, $product, $sale] = $this->scenario();
        $this->completeReturn($sale, $customer, $product, 10, true);

        $report = $this->profit();

        $this->assertSame(9000.0, (float) $report['revenue']);
        $this->assertSame(1800.0, (float) $report['sale_returns']);
        $this->assertSame(7200.0, (float) $report['net_revenue']);
        $this->assertSame(4400.0, (float) $report['cogs']);
        $this->assertSame(2800.0, (float) $report['gross_profit']);
    }

    public function test_multiple_partial_returns_accumulate_original_cost(): void
    {
        [$company, $admin, $customer, $product, $sale] = $this->scenario();
        $this->completeReturn($sale, $customer, $product, 5, true);
        $this->completeReturn($sale, $customer, $product, 5, true);

        $report = $this->profit();
        $this->assertSame(4400.0, (float) $report['cogs']);
        $this->assertSame(2800.0, (float) $report['gross_profit']);
    }

    public function test_non_restocking_return_defaults_to_retaining_original_cogs(): void
    {
        [$company, $admin, $customer, $product, $sale] = $this->scenario();
        $this->completeReturn($sale, $customer, $product, 10, false);

        $report = $this->profit();
        $this->assertSame(5500.0, (float) $report['cogs']);
        $this->assertSame(1700.0, (float) $report['gross_profit']);
    }

    public function test_company_policy_can_reverse_non_restocking_cogs_and_is_snapshotted(): void
    {
        [$company, $admin, $customer, $product, $sale] = $this->scenario();
        app(CompanySettingService::class)->update($company, [
            'accounting' => ['non_restocking_return_cogs' => 'reverse'],
        ]);

        $this->completeReturn($sale, $customer, $product, 10, false);
        $this->assertSame(4400.0, (float) $this->profit()['cogs']);

        // Changing the policy later must not rewrite this completed return.
        app(CompanySettingService::class)->update($company, [
            'accounting' => ['non_restocking_return_cogs' => 'retain'],
        ]);
        $this->assertSame(4400.0, (float) $this->profit()['cogs']);
    }

    public function test_full_return_reverses_all_original_cogs(): void
    {
        [$company, $admin, $customer, $product, $sale] = $this->scenario();
        $this->completeReturn($sale, $customer, $product, 50, true);
        $report = $this->profit();
        $this->assertSame(0.0, (float) $report['net_revenue']);
        $this->assertSame(0.0, (float) $report['cogs']);
        $this->assertSame(0.0, (float) $report['gross_profit']);
    }

    public function test_reversed_return_is_excluded_from_cogs_reversal(): void
    {
        [$company, $admin, $customer, $product, $sale] = $this->scenario();
        $return = $this->completeReturn($sale, $customer, $product, 10, true);
        app(ReturnService::class)->reverseReturn($return->id, 'test reversal');

        $report = $this->profit();
        $this->assertSame(0.0, (float) $report['sale_returns']);
        $this->assertSame(5500.0, (float) $report['cogs']);
        $this->assertSame(3500.0, (float) $report['gross_profit']);
    }

    public function test_day_book_and_financial_overview_use_the_same_net_cogs(): void
    {
        [, , $customer, $product, $sale] = $this->scenario();
        $this->completeReturn($sale, $customer, $product, 10, true);

        $filters = new ReportFilters(
            dateFrom: now()->format('Y-m-d'),
            dateTo: now()->format('Y-m-d'),
        );

        $financial = app(FinancialReportService::class)->overview($filters);
        $dayBook = app(DayBookReportService::class)->generate($filters);

        $this->assertSame(2800.0, (float) $financial['summary']['gross_profit']);
        $this->assertSame(4400.0, (float) $dayBook['summary']['cogs']);
        $this->assertSame(2800.0, (float) $dayBook['summary']['gross_profit']);
    }

    public function test_return_after_purchase_cost_change_uses_original_sale_snapshot(): void
    {
        [$company, $admin, $customer, $product, $sale] = $this->scenario();
        $product->update(['average_cost' => 500]);
        $this->completeReturn($sale, $customer, $product, 10, true);

        $this->assertSame(4400.0, (float) $this->profit()['cogs']);
    }
}
