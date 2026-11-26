<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\CompanyProductStock;
use App\Models\Contact;
use App\Models\Product;
use App\Models\PurchaseBill;
use App\Models\ReturnModel;
use App\Models\Sale;
use App\Models\SellingUnit;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Each company owns its own product row, so every stock workflow is naturally
 * company-isolated. The two company products deliberately share a SKU.
 */
class StockWorkflowIsolationTest extends CompanyTestCase
{
    public function test_adjustments_create_only_the_active_company_stock_row(): void
    {
        [$companyA, $companyB, $userA, $userB, $productA, $productB] = $this->twoCompanyProducts();

        $this->actingInCompany($userA, $companyA)
            ->post('/inventory/adjust', [
                'product_id' => $productA->id,
                'type' => 'adjustment',
                'quantity' => 4,
            ])
            ->assertRedirect();

        $this->assertSame(4.0, $this->stock($companyA, $productA));
        $this->assertDatabaseMissing('company_product_stock', [
            'company_id' => $companyB->id,
            'product_id' => $productB->id,
        ]);

        $this->actingInCompany($userB, $companyB)
            ->get('/inventory')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('products.0.stock_quantity', 0)
                ->where('products.0.status', 'out-of-stock'));

        $this->actingInCompany($userB, $companyB)
            ->post('/inventory/adjust', [
                'product_id' => $productB->id,
                'type' => 'adjustment',
                'quantity' => 2,
            ])
            ->assertRedirect();

        $this->assertSame(4.0, $this->stock($companyA, $productA));
        $this->assertSame(2.0, $this->stock($companyB, $productB));
    }

    public function test_sale_and_adjustment_movements_are_company_isolated(): void
    {
        [$companyA, $companyB, $userA, $userB, $productA, $productB] = $this->twoCompanyProducts();

        $this->adjust($userA, $companyA, $productA, 100);
        $this->adjust($userB, $companyB, $productB, 20);

        $invoice = 'SALE-ISO-' . uniqid();

        $this->actingInCompany($userA, $companyA)
            ->post('/sales', [
                'invoice_number' => $invoice,
                'date' => '2026-11-06',
                'items' => [[
                    'product_id' => $productA->id,
                    'quantity' => 5,
                    'packaging_quantity' => 5,
                    'packaging_name' => 'Piece',
                    'unit_price' => 10,
                    'total' => 50,
                ]],
                'amount_paid' => 50,
                'payment_method' => 'cash',
                'payment_status' => 'paid',
                'source' => 'pos',
            ])
            ->assertRedirect();

        $this->assertSame(95.0, $this->stock($companyA, $productA));
        $this->assertSame(20.0, $this->stock($companyB, $productB));

        $this->assertDatabaseMissing('inventory_transactions', [
            'company_id' => $companyB->id,
            'reference' => $invoice,
        ]);

        $this->actingInCompany($userB, $companyB)
            ->get('/inventory')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('products.0.stock_quantity', 20)
                ->where('products.0.status', 'in-stock'));
    }

    public function test_purchase_stock_and_cost_are_company_isolated(): void
    {
        [$companyA, $companyB, $userA, $userB, $productA, $productB] = $this->twoCompanyProducts();

        $this->adjust($userB, $companyB, $productB, 20);

        $supplier = Contact::create([
            'company_id' => $companyA->id,
            'type' => 'organization',
            'roles' => ['supplier'],
            'name' => 'Isolation Supplier',
            'phone' => '0300-ISO-SUP',
        ]);

        $invoice = 'PUR-ISO-' . uniqid();

        $this->actingInCompany($userA, $companyA)
            ->post('/purchases', [
                'invoice_ref' => $invoice,
                'supplier_id' => $supplier->id,
                'date' => '2026-11-06',
                'items' => [[
                    'product_id' => $productA->id,
                    'purchase_pack_qty' => 1,
                    'purchase_quantity' => 10,
                    'purchase_pack_name' => 'Piece',
                    'unit_cost' => 100,
                ]],
                'amount_paid' => 1000,
                'payment_status' => 'paid',
                'status' => 'received',
            ])
            ->assertRedirect();

        $this->assertSame(10.0, $this->stock($companyA, $productA));
        $this->assertSame(20.0, $this->stock($companyB, $productB));

        $stockA = CompanyProductStock::forCompany($companyA->id)->where('product_id', $productA->id)->firstOrFail();
        $stockB = CompanyProductStock::forCompany($companyB->id)->where('product_id', $productB->id)->firstOrFail();

        $this->assertSame(100.0, (float) $stockA->last_purchase_cost);
        $this->assertNull($stockB->last_purchase_cost);

        $this->assertDatabaseMissing('inventory_transactions', [
            'company_id' => $companyB->id,
            'reference' => $invoice,
        ]);

        $this->actingInCompany($userB, $companyB)
            ->get('/purchases')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('purchases', 0));
    }

    public function test_sale_return_stock_is_company_isolated(): void
    {
        [$companyA, $companyB, $userA, $userB, $productA, $productB] = $this->twoCompanyProducts();

        $this->adjust($userA, $companyA, $productA, 100);
        $this->adjust($userB, $companyB, $productB, 20);

        $invoice = 'SALE-RET-ISO-' . uniqid();

        $this->actingInCompany($userA, $companyA)
            ->post('/sales', [
                'invoice_number' => $invoice,
                'date' => '2026-11-06',
                'items' => [[
                    'product_id' => $productA->id,
                    'quantity' => 5,
                    'packaging_quantity' => 5,
                    'packaging_name' => 'Piece',
                    'unit_price' => 10,
                    'total' => 50,
                ]],
                'amount_paid' => 50,
                'payment_method' => 'cash',
                'payment_status' => 'paid',
                'source' => 'pos',
            ])
            ->assertRedirect();

        $sale = Sale::forCompany($companyA->id)->where('invoice_number', $invoice)->firstOrFail();
        $saleItem = $sale->items()->firstOrFail();

        $this->actingInCompany($userA, $companyA)
            ->post('/returns/sale', [
                'reference_id' => $sale->id,
                'return_date' => '2026-11-06',
                'items' => [[
                    'reference_item_id' => $saleItem->id,
                    'reference_item_type' => 'sale_item',
                    'product_id' => $productA->id,
                    'product_name' => $productA->name,
                    'packaging_name' => 'Piece',
                    'quantity' => 2,
                    'base_quantity' => 2,
                    'unit_price' => 10,
                    'total' => 20,
                    'restock' => true,
                ]],
                'subtotal' => 20,
                'grand_total' => 20,
                'refund_amount' => 20,
                'refund_method' => 'cash',
            ])
            ->assertRedirect();

        $return = ReturnModel::forCompany($companyA->id)->latest('id')->firstOrFail();

        $this->actingInCompany($userA, $companyA)
            ->post("/returns/{$return->id}/complete")
            ->assertRedirect();

        $this->assertSame(97.0, $this->stock($companyA, $productA));
        $this->assertSame(20.0, $this->stock($companyB, $productB));

        $this->actingInCompany($userB, $companyB)
            ->get("/returns/{$return->id}")
            ->assertNotFound();
    }

    public function test_purchase_return_stock_is_company_isolated(): void
    {
        [$companyA, $companyB, $userA, $userB, $productA, $productB] = $this->twoCompanyProducts();

        $this->adjust($userA, $companyA, $productA, 100);
        $this->adjust($userB, $companyB, $productB, 20);

        $supplier = Contact::create([
            'company_id' => $companyA->id,
            'type' => 'organization',
            'roles' => ['supplier'],
            'name' => 'Return Supplier',
            'phone' => '0300-RET-SUP',
        ]);

        $invoice = 'PUR-RET-ISO-' . uniqid();

        $this->actingInCompany($userA, $companyA)
            ->post('/purchases', [
                'invoice_ref' => $invoice,
                'supplier_id' => $supplier->id,
                'date' => '2026-11-06',
                'items' => [[
                    'product_id' => $productA->id,
                    'purchase_pack_qty' => 1,
                    'purchase_quantity' => 10,
                    'purchase_pack_name' => 'Piece',
                    'unit_cost' => 100,
                ]],
                'amount_paid' => 1000,
                'payment_status' => 'paid',
                'status' => 'received',
            ])
            ->assertRedirect();

        $purchase = PurchaseBill::forCompany($companyA->id)->where('invoice_ref', $invoice)->firstOrFail();
        $purchaseItem = $purchase->items()->firstOrFail();

        $this->actingInCompany($userA, $companyA)
            ->post('/returns/purchase', [
                'reference_id' => $purchase->id,
                'return_date' => '2026-11-06',
                'contact_id' => $supplier->id,
                'items' => [[
                    'reference_item_id' => $purchaseItem->id,
                    'reference_item_type' => 'purchase_bill_item',
                    'product_id' => $productA->id,
                    'product_name' => $productA->name,
                    'packaging_name' => 'Piece',
                    'quantity' => 3,
                    'base_quantity' => 3,
                    'unit_price' => 100,
                    'total' => 300,
                    'restock' => true,
                ]],
                'subtotal' => 300,
                'grand_total' => 300,
                'refund_amount' => 0,
                'refund_method' => 'cash',
            ])
            ->assertRedirect();

        $return = ReturnModel::forCompany($companyA->id)->latest('id')->firstOrFail();

        $this->actingInCompany($userA, $companyA)
            ->post("/returns/{$return->id}/complete")
            ->assertRedirect();

        $this->assertSame(107.0, $this->stock($companyA, $productA));
        $this->assertSame(20.0, $this->stock($companyB, $productB));

        $this->actingInCompany($userB, $companyB)
            ->get("/returns/{$return->id}")
            ->assertNotFound();
    }

    private function twoCompanyProducts(): array
    {
        $organization = $this->organization('FLOW');
        $companyA = $this->company($organization, 'FLOWA');
        $companyB = $this->company($organization, 'FLOWB');

        $userA = $this->user();
        $this->member($userA, $companyA, CompanyRole::Admin);
        $userB = $this->user();
        $this->member($userB, $companyB, CompanyRole::Admin);

        $sku = 'FLOW-' . uniqid();

        $productA = $this->makeProduct($companyA, $sku);
        $productB = $this->makeProduct($companyB, $sku);

        return [$companyA, $companyB, $userA, $userB, $productA, $productB];
    }

    private function makeProduct($company, string $sku): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Workflow Product',
            'sku' => $sku,
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'low_stock_threshold' => 5,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 10,
            'is_default' => true,
        ]);

        return $product;
    }

    private function adjust($user, $company, Product $product, float $quantity): void
    {
        $this->actingInCompany($user, $company)
            ->post('/inventory/adjust', [
                'product_id' => $product->id,
                'type' => 'adjustment',
                'quantity' => $quantity,
            ])
            ->assertRedirect();
    }

    private function stock($company, Product $product): float
    {
        return (float) CompanyProductStock::forCompany($company->id)
            ->where('product_id', $product->id)
            ->firstOrFail()
            ->stock_quantity;
    }
}
