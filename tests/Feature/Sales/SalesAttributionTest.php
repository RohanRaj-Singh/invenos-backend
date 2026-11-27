<?php

namespace Tests\Feature\Sales;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class SalesAttributionTest extends CompanyTestCase
{
    private function productFor($company): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Attribution Product',
            'sku' => 'ATTR-' . uniqid(),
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

    private function payload(Product $product, array $extra = []): array
    {
        return array_merge([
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
        ], $extra);
    }

    public function test_sale_records_salesman_and_cashier_from_authenticated_user(): void
    {
        $organization = $this->organization('ATTR');
        $company = $this->company($organization, 'ATTRCO');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);
        $product = $this->productFor($company);

        $this->actingInCompany($salesman, $company)
            ->post('/sales', $this->payload($product, ['created_by' => 'spoofed-user']))
            ->assertRedirect();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();

        $this->assertSame($salesman->id, (int) $sale->salesman_id);
        $this->assertSame($salesman->id, (int) $sale->cashier_id);
        $this->assertSame($salesman->username, $sale->created_by);
    }

    public function test_a_salesman_cannot_attribute_a_sale_to_someone_else(): void
    {
        $organization = $this->organization('ATTR2');
        $company = $this->company($organization, 'ATTR2CO');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);
        $other = $this->user('salesman');
        $this->member($other, $company, CompanyRole::Salesman);
        $product = $this->productFor($company);

        $this->actingInCompany($salesman, $company)
            ->post('/sales', $this->payload($product, ['salesman_id' => $other->id]))
            ->assertSessionHasErrors('salesman_id');

        $this->assertSame(0, Sale::forCompany($company->id)->count());
    }

    public function test_an_admin_can_attribute_a_sale_to_another_employee(): void
    {
        $organization = $this->organization('ATTR3');
        $company = $this->company($organization, 'ATTR3CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);
        $product = $this->productFor($company);

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, ['salesman_id' => $salesman->id]))
            ->assertRedirect();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame($salesman->id, (int) $sale->salesman_id);
        $this->assertSame($admin->id, (int) $sale->cashier_id);
    }

    public function test_salesmen_only_see_their_own_sales(): void
    {
        $organization = $this->organization('ATTR4');
        $company = $this->company($organization, 'ATTR4CO');
        $a = $this->user('salesman');
        $this->member($a, $company, CompanyRole::Salesman);
        $b = $this->user('salesman');
        $this->member($b, $company, CompanyRole::Salesman);
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $product = $this->productFor($company);

        $this->actingInCompany($a, $company)->post('/sales', $this->payload($product))->assertRedirect();

        $this->actingInCompany($b, $company)
            ->get('/sales')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('sales', 0));

        $this->actingInCompany($admin, $company)
            ->get('/sales')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('sales', 1));
    }
}
