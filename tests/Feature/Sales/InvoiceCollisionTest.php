<?php

namespace Tests\Feature\Sales;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Sales\DTOs\CreateSaleData;
use App\Domains\Sales\DTOs\SaleItemData;
use App\Domains\Sales\Services\SaleService;
use App\Models\Contact;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Tests\Feature\Company\CompanyTestCase;

class InvoiceCollisionTest extends CompanyTestCase
{
    public function test_a_duplicate_invoice_number_is_retried_once(): void
    {
        $company = $this->company($this->organization('INVC'), 'INVC-A');
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $product = Product::create([
            'name' => 'Race Product', 'sku' => 'RACE-1', 'base_unit_id' => 'piece',
            'track_inventory' => true, 'stock_quantity' => 10, 'default_purchase_cost' => 10,
            'status' => 'in-stock', 'created_by' => 'test',
        ]);
        SellingUnit::create([
            'product_id' => $product->id, 'name' => 'Piece', 'unit_id' => 'piece',
            'quantity' => 1, 'sale_price' => 100, 'is_default' => true,
        ]);

        // Simulates the row a concurrent checkout created after validation.
        Sale::create([
            'company_id' => $company->id,
            'invoice_number' => 'INV-RACE-1',
            'date' => now()->toDateString(),
            'subtotal' => 0, 'grand_total' => 0, 'amount_paid' => 0,
            'outstanding_balance' => 0, 'payment_status' => 'unpaid', 'created_by' => 'test',
        ]);

        $customer = Contact::create([
            'company_id' => $company->id, 'type' => 'person', 'roles' => ['customer'],
            'name' => 'Race Customer', 'phone' => '0300-1234567',
        ]);

        $sale = app(SaleService::class)->create(new CreateSaleData(
            invoiceNumber: 'INV-RACE-1',
            customerId: $customer->id,
            customerName: $customer->name,
            date: now()->toDateString(),
            items: [SaleItemData::fromArray([
                'product_id' => $product->id,
                'product_name' => 'Race Product',
                'quantity' => 1,
                'base_unit_quantity' => 1,
                'base_quantity' => 1,
                'unit_price' => 100,
                'total' => 100,
            ])],
            discount: 0,
            amountPaid: 0,
            paymentMethod: 'cash',
            paymentStatus: 'unpaid',
            source: 'pos',
            notes: null,
            createdBy: 'test',
        ));

        $this->assertNotSame('INV-RACE-1', $sale->invoice_number);
        $this->assertStringStartsWith('INV-RACE-', $sale->invoice_number);
        $this->assertSame(2, Sale::forCompany($company->id)->count());
    }
}
