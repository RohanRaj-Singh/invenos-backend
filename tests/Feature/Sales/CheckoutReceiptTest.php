<?php

namespace Tests\Feature\Sales;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class CheckoutReceiptTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_checkout_returns_the_persisted_sale_for_the_receipt(): void
    {
        [$company, $user, $product, $unit, $customer] = $this->scenario();

        $this->actingInCompany($user, $company)->post('/sales', [
            'checkout_idempotency_key' => (string) \Illuminate\Support\Str::uuid(),
            'customer_id' => $customer->id,
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 2,
                'packaging_quantity' => 2,
                'unit_price' => 100,
                'total' => 200,
                'selling_unit_id' => $unit->id,
            ]],
            'amount_paid' => 300,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'source' => 'pos',
            'with_sale' => true,
        ])->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('pos/SaleBill')
            ->where('receiptSale.subtotal', 200)
            ->where('receiptSale.grand_total', 200)
            ->where('receiptSale.amount_paid', 200)
            ->where('receiptSale.change_amount', 100)
            ->where('receiptSale.outstanding_balance', 0)
            ->where('receiptSale.items.0.quantity', 2)
            ->has('receiptSale.invoice_number')
            ->has('receiptSale.id'));
    }

    public function test_sale_receipt_endpoint_returns_the_persisted_sale(): void
    {
        [$company, $user, $product, $unit, $customer] = $this->scenario();

        $this->actingInCompany($user, $company)->post('/sales', [
            'customer_id' => $customer->id,
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 1,
                'packaging_quantity' => 1,
                'unit_price' => 100,
                'total' => 100,
                'selling_unit_id' => $unit->id,
            ]],
            'amount_paid' => 100,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'source' => 'pos',
        ])->assertRedirect();

        $sale = Sale::forCompany($company->id)->firstOrFail();

        $this->actingInCompany($user, $company)
            ->get("/sales/{$sale->id}/receipt")
            ->assertOk()
            ->assertJsonPath('sale.id', $sale->id)
            ->assertJsonPath('sale.invoice_number', $sale->invoice_number)
            ->assertJsonPath('sale.grand_total', 100)
            ->assertJsonPath('sale.items.0.quantity', 1);
    }

    private function scenario(): array
    {
        $organization = $this->organization('RCPT');
        $company = $this->company($organization, 'RCPT-A');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);

        $customer = Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Receipt Customer',
            'phone' => '0300-1',
        ]);

        $product = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Receipt Product',
            'sku' => 'RCPT-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 10,
            'track_inventory' => true,
        ]);
        $unit = SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);
        $this->adopt($company, $product);
        \App\Models\CompanyProductStock::query()->updateOrCreate(
            ['company_id' => $company->id, 'product_id' => $product->id],
            ['stock_quantity' => 10, 'uncosted_qty' => 0, 'status' => 'in-stock'],
        );

        return [$company, $user, $product, $unit, $customer];
    }
}
