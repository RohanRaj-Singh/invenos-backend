<?php

namespace Tests\Feature\Sales;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use App\Models\Product;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class SaleReceiptPhoneTest extends CompanyTestCase
{
    private function productFor($company): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Receipt Product',
            'sku' => 'RCPT-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 100,
            'track_inventory' => true,
            'allow_negative_stock' => true,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);

        DB::table('company_product_stock')->insert([
            'company_id' => $company->id,
            'product_id' => $product->id,
            'stock_quantity' => 100,
            'status' => 'in-stock',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $product;
    }

    private function customer($company, string $name, string $phone): Contact
    {
        return Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => $name,
            'phone' => $phone,
        ]);
    }

    private function payload(Product $product, Contact $customer): array
    {
        return [
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 1,
                'packaging_quantity' => 1,
                'packaging_name' => 'Piece',
                'unit_price' => 100,
                'total' => 100,
            ]],
            'customer_id' => $customer->id,
            'amount_paid' => 100,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'source' => 'pos',
        ];
    }

    public function test_pos_receipt_carries_the_sale_customer_phone(): void
    {
        $organization = $this->organization('RCPT');
        $company = $this->company($organization, 'RCPTCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $product = $this->productFor($company);
        $buyer = $this->customer($company, 'Buyer One', '0300 1234567');
        // A second customer proves the phone comes from the sale, not the first contact.
        $this->customer($company, 'Buyer Two', '03451112233');

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, $buyer) + ['with_sale' => true])
            ->assertInertia(fn (Assert $page) => $page
                ->where('receiptSale.customer.name', 'Buyer One')
                ->where('receiptSale.customer.phone', '0300 1234567')
                ->where('receiptSale.customer.whatsapp', '923001234567'));
    }

    public function test_sale_detail_exposes_the_normalized_whatsapp_number(): void
    {
        $organization = $this->organization('RCPT2');
        $company = $this->company($organization, 'RCPT2CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $product = $this->productFor($company);
        $buyer = $this->customer($company, 'Buyer Three', '+92 300 1234567');

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, $buyer));

        $sale = \App\Models\Sale::forCompany($company->id)->latest('id')->firstOrFail();

        $this->actingInCompany($admin, $company)
            ->get("/sales/{$sale->id}")
            ->assertInertia(fn (Assert $page) => $page
                ->where('sale.customer.phone', '+92 300 1234567')
                ->where('sale.customer.whatsapp', '923001234567'));
    }

    public function test_walk_in_sale_has_no_whatsapp_number(): void
    {
        $organization = $this->organization('RCPT3');
        $company = $this->company($organization, 'RCPT3CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $product = $this->productFor($company);

        $payload = [
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 1,
                'packaging_quantity' => 1,
                'packaging_name' => 'Piece',
                'unit_price' => 100,
                'total' => 100,
            ]],
            'amount_paid' => 100,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'source' => 'pos',
            'with_sale' => true,
        ];

        $this->actingInCompany($admin, $company)
            ->post('/sales', $payload)
            ->assertInertia(fn (Assert $page) => $page
                ->where('receiptSale.customer.whatsapp', null));
    }
}
