<?php

namespace Tests\Feature\Sales;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Company;
use App\Models\Product;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

/**
 * The POS product lookup: bounded, company-scoped and able to find a product
 * by name, SKU or exact barcode without shipping the catalogue to the browser.
 */
class PosProductSearchTest extends CompanyTestCase
{
    private Company $company;

    private $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $organization = $this->organization('PSR');
        $this->company = $this->company($organization, 'PSRCO');
        $this->admin = $this->user();
        $this->member($this->admin, $this->company, CompanyRole::Admin);
    }

    private function acting()
    {
        return $this->actingInCompany($this->admin, $this->company);
    }

    private function product(
        Company $company,
        string $name,
        string $sku,
        ?string $barcode = null,
        ?string $archivedAt = null,
    ): Product {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => $name,
            'sku' => $sku,
            'barcode' => $barcode,
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'track_inventory' => true,
            'allow_negative_stock' => true,
        ]);
        $product->forceFill(['company_id' => $company->id, 'archived_at' => $archivedAt])->save();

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
            'stock_quantity' => 25,
            'status' => 'in-stock',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $product;
    }

    public function test_name_search_is_company_scoped_and_bounded(): void
    {
        $this->product($this->company, 'Alpha Widget', 'AW-1');
        $this->product($this->company, 'Beta Widget', 'BW-1');
        $this->product($this->company, 'Gamma Widget', 'GW-1');

        $other = $this->company($this->organization('PSRO'), 'PSROO');
        $this->product($other, 'Alpha Widget Other', 'AW-OTHER');

        $response = $this->acting()->getJson('/sales/pos/products?q=widget&limit=2');

        $response->assertOk()->assertJsonCount(2, 'products');
        $names = array_column($response->json('products'), 'name');
        $this->assertNotContains('Alpha Widget Other', $names);

        $first = $response->json('products.0');
        $this->assertArrayHasKey('selling_units', $first);
        $this->assertSame(25.0, (float) $first['stock_quantity']);
    }

    public function test_sku_and_exact_barcode_are_found(): void
    {
        $target = $this->product($this->company, 'Unrelated Name', 'SKU-EXACT-1', '1234567890');
        $this->product($this->company, 'Another Product', 'OTHER-1', '9999999999');

        $byBarcode = $this->acting()->getJson('/sales/pos/products?q=1234567890');
        $byBarcode->assertOk();
        $this->assertSame($target->id, $byBarcode->json('products.0.id'));

        $bySku = $this->acting()->getJson('/sales/pos/products?q=SKU-EXACT-1');
        $bySku->assertOk();
        $this->assertSame($target->id, $bySku->json('products.0.id'));
    }

    public function test_archived_products_are_excluded(): void
    {
        $this->product($this->company, 'Archived Widget', 'ARC-1', null, now()->toDateTimeString());

        $this->acting()->getJson('/sales/pos/products?q=Archived')->assertOk()->assertJsonCount(0, 'products');
    }

    public function test_the_result_limit_is_bounded(): void
    {
        for ($i = 1; $i <= 10; $i++) {
            $this->product($this->company, "Bounded Item {$i}", "BND-{$i}");
        }

        $this->acting()->getJson('/sales/pos/products?q=Bounded&limit=3')
            ->assertOk()
            ->assertJsonCount(3, 'products');

        $this->acting()->getJson('/sales/pos/products?q=Bounded')
            ->assertOk()
            ->assertJsonCount(8, 'products');

        $this->acting()->getJson('/sales/pos/products?q=Bounded&limit=99')
            ->assertStatus(422);
    }

    public function test_pos_search_requires_the_create_permission(): void
    {
        $salesman = $this->user();
        $this->member($salesman, $this->company, CompanyRole::Salesman);
        DB::table('company_user')
            ->where('company_id', $this->company->id)
            ->where('user_id', $salesman->id)
            ->update(['permission_overrides' => json_encode(['sales.create' => false])]);

        $this->actingInCompany($salesman, $this->company)
            ->getJson('/sales/pos/products?q=Widget')
            ->assertForbidden();
    }

    public function test_the_pos_page_no_longer_ships_the_catalogue(): void
    {
        $this->product($this->company, 'Not Shipped Widget', 'NS-1');

        $this->acting()->get('/sales/pos')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('pos/SaleBill')
                ->missing('products')
                ->has('customers'));
    }
    public function test_search_terms_are_bound_not_interpolated(): void
    {
        $this->product($this->company, 'Bound Widget', 'BD-1');

        $this->acting()
            ->getJson('/sales/pos/products?q='.urlencode("%' OR 1=1 --"))
            ->assertOk()
            ->assertJsonCount(0, 'products');
    }}
