<?php

namespace Tests\Feature\Warehouse;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Purchasing\DTOs\CreatePurchaseData;
use App\Domains\Purchasing\DTOs\PurchaseItemData;
use App\Domains\Purchasing\Services\PurchaseService;
use App\Domains\Sales\DTOs\CreateSaleData;
use App\Domains\Sales\DTOs\SaleItemData;
use App\Domains\Sales\Services\SaleService;
use App\Domains\Settings\Services\CompanySettingService;
use App\Models\CompanyProductStock;
use App\Models\Contact;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Tests\Feature\Company\CompanyTestCase;

class NegativeInventoryCostingTest extends CompanyTestCase
{
    private function scenario(): array
    {
        $organization = $this->organization('NEG');
        $company = $this->company($organization, 'NEG1');
        $admin = $this->user('salesman');
        $this->member($admin, $company, CompanyRole::Admin);
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);
        app(CompanySettingService::class)->update($company, [
            'inventory' => ['allow_negative_stock' => true],
        ]);

        $product = Product::create([
            'organization_id' => $organization->id,
            'company_id' => $company->id,
            'name' => 'Negative Cost Product',
            'sku' => 'NEG-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'track_inventory' => true,
        ]);
        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 150,
            'is_default' => true,
        ]);

        return [$company, $admin, $product];
    }

    private function sale($admin, $customer, $product, float $qty): Sale
    {
        return app(SaleService::class)->create(
            new CreateSaleData(
                invoiceNumber: 'NEG-SALE-' . uniqid(),
                customerId: $customer->id,
                customerName: $customer->name,
                date: now()->format('Y-m-d'),
                items: [new SaleItemData(
                    productId: $product->id,
                    productName: $product->name,
                    packagingQuantity: $qty,
                    baseUnitQuantity: 1,
                    baseQuantity: $qty,
                    unitPrice: 150,
                    total: $qty * 150,
                    packagingName: 'Piece',
                    discountPct: 0,
                    category: 'General',
                    sellingUnitId: $product->sellingUnits()->value('id'),
                )],
                discount: 0,
                amountPaid: $qty * 150,
                paymentMethod: 'cash',
                paymentStatus: 'paid',
                source: 'pos',
                notes: null,
                createdBy: 'test',
            ),
            actor: $admin,
            salesmanId: $admin->id,
        );
    }

    private function purchase($company, $supplier, $product, float $qty, float $cost): void
    {
        app(PurchaseService::class)->create(new CreatePurchaseData(
            invoiceRef: 'NEG-PUR-' . uniqid(),
            supplierId: $supplier->id,
            date: now()->format('Y-m-d'),
            items: [new PurchaseItemData(
                productId: $product->id,
                productName: $product->name,
                purchasePackQty: 1,
                purchaseQuantity: $qty,
                unitCost: $cost,
                totalCost: $qty * $cost,
                packName: 'Piece',
            )],
            discount: 0,
            amountPaid: 0,
            paymentMethod: 'cash',
            paymentStatus: 'unpaid',
            status: 'received',
            notes: null,
            createdBy: 'test',
        ));
    }

    public function test_negative_sale_keeps_unresolved_cost_and_later_purchase_does_not_rewrite_it(): void
    {
        [$company, $admin, $product] = $this->scenario();
        $customer = Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Negative Customer',
            'phone' => '0300-NEG',
        ]);
        $supplier = Contact::create([
            'company_id' => $company->id,
            'type' => 'organization',
            'roles' => ['supplier'],
            'name' => 'Negative Supplier',
            'phone' => '0300-SUP',
        ]);

        $sale = $this->sale($admin, $customer, $product, 5);
        $this->assertSame(-5.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
        $this->assertNull($sale->items()->firstOrFail()->cost_price);

        $this->purchase($company, $supplier, $product, 10, 100);

        $this->assertSame(5.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
        $this->assertSame(100.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('average_cost'));
        $this->assertNull($sale->items()->firstOrFail()->fresh()->cost_price);
    }

    public function test_multiple_purchases_after_negative_sale_move_average_without_reconciling_sale_cost(): void
    {
        [$company, $admin, $product] = $this->scenario();
        $customer = Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Negative Customer 2',
            'phone' => '0300-NEG2',
        ]);
        $supplier = Contact::create([
            'company_id' => $company->id,
            'type' => 'organization',
            'roles' => ['supplier'],
            'name' => 'Negative Supplier 2',
            'phone' => '0300-SUP2',
        ]);

        $sale = $this->sale($admin, $customer, $product, 5);
        $this->purchase($company, $supplier, $product, 10, 100);
        $this->purchase($company, $supplier, $product, 10, 120);

        $stock = CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->firstOrFail();
        $this->assertSame(15.0, (float) $stock->stock_quantity);
        $this->assertEqualsWithDelta(113.333333, (float) $stock->average_cost, 0.000001);
        $this->assertNull($sale->items()->firstOrFail()->cost_price);
    }
}
