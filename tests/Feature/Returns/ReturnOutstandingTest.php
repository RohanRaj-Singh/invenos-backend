<?php

namespace Tests\Feature\Returns;

use App\Domains\Returns\DTOs\ReturnCreateData;
use App\Domains\Returns\DTOs\ReturnItemData;
use App\Domains\Returns\Services\ReturnService;
use App\Domains\Sales\DTOs\CreateSaleData;
use App\Domains\Sales\DTOs\SaleItemData;
use App\Domains\Sales\Services\SaleService;
use App\Models\Contact;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * A return is a credit note: it must settle part of the receivable, and a
 * reversal must give the original outstanding amount back.
 */
class ReturnOutstandingTest extends TestCase
{
    use RefreshDatabase;

    private Product $product;

    private Contact $customer;

    private Sale $sale;

    protected function setUp(): void
    {
        parent::setUp();

        $this->product = Product::create([
            'name' => 'Capsule', 'sku' => 'CAP-OUT-1', 'base_unit_id' => 'capsule',
            'track_inventory' => true, 'stock_quantity' => 1000,
            'default_purchase_cost' => 60, 'status' => 'in-stock', 'created_by' => 'test',
        ]);

        $this->customer = Contact::create([
            'name' => 'Ali', 'phone' => '0300-2', 'roles' => ['customer'],
            'type' => 'person', 'opening_balance' => 0, 'current_balance' => 0,
        ]);

        SellingUnit::create([
            'product_id' => $this->product->id,
            'name' => 'Capsule',
            'unit_id' => 'capsule',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);

        // Partially paid: 1000 total, 400 paid, 600 outstanding.
        $this->sale = app(SaleService::class)->create(new CreateSaleData(
            invoiceNumber: 'INV-OUT-1',
            customerId: $this->customer->id,
            customerName: 'Ali',
            date: '2026-10-10',
            items: [SaleItemData::fromArray([
                'product_id' => $this->product->id,
                'product_name' => 'Capsule',
                'quantity' => 10,
                'base_unit_quantity' => 1,
                'base_quantity' => 10,
                'unit_price' => 100,
                'total' => 1000,
            ])],
            discount: 0,
            amountPaid: 400,
            paymentMethod: 'cash',
            paymentStatus: 'partial',
            source: 'pos',
            notes: null,
            createdBy: 'test',
        ));
    }

    public function test_a_completed_return_reduces_outstanding_and_a_reversal_restores_it(): void
    {
        $service = app(ReturnService::class);
        $return = $service->createReturn($this->returnData());
        $service->completeReturn($return->id);

        $sale = $this->sale->fresh();
        $this->assertSame(200.0, (float) $sale->outstanding_balance);
        $this->assertSame('partial', $sale->payment_status);

        $service->reverseReturn($return->id, 'tester');

        $sale = $this->sale->fresh();
        $this->assertSame(600.0, (float) $sale->outstanding_balance);
        $this->assertSame('partial', $sale->payment_status);
    }

    public function test_a_return_that_covers_the_balance_clears_it(): void
    {
        $service = app(ReturnService::class);
        $return = $service->createReturn($this->returnData(grand: 600, qty: 6));
        $service->completeReturn($return->id);

        $sale = $this->sale->fresh();
        $this->assertSame(0.0, (float) $sale->outstanding_balance);
        $this->assertSame('paid', $sale->payment_status);
    }

    public function test_multiple_partial_returns_accumulate_and_reverse_independently(): void
    {
        $service = app(ReturnService::class);

        $first = $service->createReturn($this->returnData());
        $service->completeReturn($first->id);
        $this->assertSame(200.0, (float) $this->sale->fresh()->outstanding_balance);

        $second = $service->createReturn($this->returnData(grand: 200, qty: 2));
        $service->completeReturn($second->id);
        $this->assertSame(0.0, (float) $this->sale->fresh()->outstanding_balance);
        $this->assertSame('paid', $this->sale->fresh()->payment_status);

        $service->reverseReturn($second->id, 'tester');
        $this->assertSame(200.0, (float) $this->sale->fresh()->outstanding_balance);

        $service->reverseReturn($first->id, 'tester');
        $this->assertSame(600.0, (float) $this->sale->fresh()->outstanding_balance);
        $this->assertSame('partial', $this->sale->fresh()->payment_status);
    }

    private function returnData(float $grand = 400, float $qty = 4): ReturnCreateData
    {
        $saleItem = $this->sale->items()->firstOrFail();

        return new ReturnCreateData(
            type: 'SALE',
            referenceId: $this->sale->id,
            referenceType: 'sale',
            returnNumber: '',
            returnDate: '2026-10-12',
            contactId: $this->customer->id,
            contactName: 'Ali',
            reasonId: null,
            reasonNote: 'test',
            items: [new ReturnItemData(
                referenceItemId: (int) $saleItem->id,
                referenceItemType: 'sale_item',
                productId: $this->product->id,
                productName: 'Capsule',
                sellingUnitId: null,
                packagingName: 'Capsule',
                quantity: $qty,
                baseQuantity: $qty,
                unitPrice: 100,
                total: $qty * 100,
                reasonId: null,
                notes: null,
                restock: true,
            )],
            subtotal: $grand,
            discount: 0,
            grandTotal: $grand,
            refundAmount: 0,
            refundMethod: 'cash',
            notes: null,
            createdBy: 'test',
        );
    }
}
