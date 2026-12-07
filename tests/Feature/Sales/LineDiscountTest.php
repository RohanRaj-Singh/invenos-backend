<?php

namespace Tests\Feature\Sales;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

/**
 * A line can be discounted by a percentage or by a flat rupee amount.
 *
 * A flat discount used to be impossible: `discount_pct` was the only field, so
 * "Rs 50 off this one" had to be worked out as a percentage by hand. On a
 * purchase the stored percentage was never applied to the money at all.
 */
class LineDiscountTest extends CompanyTestCase
{
    private function productFor($company, float $price = 1000): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Line Discount Product',
            'sku' => 'LD-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 1000,
            'track_inventory' => true,
            'allow_negative_stock' => true,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => $price,
            'is_default' => true,
        ]);

        DB::table('company_product_stock')->insert([
            'company_id' => $company->id,
            'product_id' => $product->id,
            'stock_quantity' => 1000,
            'status' => 'in-stock',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $product;
    }

    private function setUpCompany(): array
    {
        $organization = $this->organization('LDS');
        $company = $this->company($organization, 'LDSCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        return [$company, $admin];
    }

    private function submitSale($admin, $company, Product $product, array $item, float $pay): void
    {
        $this->actingInCompany($admin, $company)->post('/sales', [
            'items' => [$item],
            'amount_paid' => $pay,
            'payment_method' => 'cash',
            'source' => 'pos',
        ])->assertSessionHasNoErrors();
    }

    public function test_a_flat_line_discount_reduces_the_line_total(): void
    {
        [$company, $admin] = $this->setUpCompany();
        $product = $this->productFor($company, 1000);

        // 2 pieces at 1 000 = 2 000 gross, minus a flat Rs 500 = Rs 1 500.
        $this->submitSale($admin, $company, $product, [
            'product_id' => $product->id,
            'quantity' => 2,
            'packaging_quantity' => 2,
            'packaging_name' => 'Piece',
            'base_unit_quantity' => 1,
            'unit_price' => 1000,
            'total' => 1500,
            'discount_amount' => 500,
        ], 1500);

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();

        $this->assertSame(1500.0, (float) $sale->subtotal);
        $this->assertSame(1500.0, (float) $sale->grand_total);

        $item = $sale->items->first();
        $this->assertSame(500.0, (float) $item->discount_amount);
        $this->assertSame(0.0, (float) $item->discount_pct);
    }

    public function test_a_flat_discount_cannot_take_the_line_below_zero(): void
    {
        [$company, $admin] = $this->setUpCompany();
        $product = $this->productFor($company, 1000);

        // Rs 99 999 off a Rs 1 000 line must be clamped, not become a credit.
        // The bill is worth nothing afterwards, so nothing is paid.
        $this->submitSale($admin, $company, $product, [
            'product_id' => $product->id,
            'quantity' => 1,
            'packaging_quantity' => 1,
            'packaging_name' => 'Piece',
            'base_unit_quantity' => 1,
            'unit_price' => 1000,
            'total' => 0,
            'discount_amount' => 99999,
        ], 0);

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();

        $this->assertSame(0.0, (float) $sale->subtotal);
        $this->assertSame(1000.0, (float) $sale->items->first()->discount_amount, 'clamped to the line gross');
    }

    public function test_a_percentage_and_a_flat_discount_are_not_both_applied(): void
    {
        [$company, $admin] = $this->setUpCompany();
        $product = $this->productFor($company, 1000);

        // The UI offers one mode at a time; if a client sends both, the server
        // applies what it was given and the total must still be consistent.
        $this->submitSale($admin, $company, $product, [
            'product_id' => $product->id,
            'quantity' => 1,
            'packaging_quantity' => 1,
            'packaging_name' => 'Piece',
            'base_unit_quantity' => 1,
            'unit_price' => 1000,
            'total' => 500,
            'discount_pct' => 50,
            'discount_amount' => 0,
        ], 500);

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame(500.0, (float) $sale->subtotal);
    }

    public function test_a_flat_discount_counts_towards_the_employee_discount_cap(): void
    {
        [$company, $admin] = $this->setUpCompany();
        $product = $this->productFor($company, 1000);

        // A salesman with a 50% cap must not reach it through a flat amount:
        // Rs 900 off a Rs 1 000 line is a 90% discount.
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);
        DB::table('company_user')
            ->where('user_id', $salesman->id)
            ->where('company_id', $company->id)
            ->update(['max_discount_pct' => 50]);

        $this->actingInCompany($salesman, $company)->post('/sales', [
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 1,
                'packaging_quantity' => 1,
                'packaging_name' => 'Piece',
                'base_unit_quantity' => 1,
                'unit_price' => 1000,
                'total' => 100,
                'discount_amount' => 900,
            ]],
            'customer_id' => \App\Models\Contact::create([
                'company_id' => $company->id,
                'type' => 'person',
                'roles' => ['customer'],
                'name' => 'Cap Customer',
                'phone' => '0300' . random_int(1000000, 9999999),
            ])->id,
            'amount_paid' => 100,
            'payment_method' => 'cash',
            'source' => 'pos',
        ])->assertSessionHasErrors('items');

        $this->assertSame(0, Sale::forCompany($company->id)->count());
    }
}
