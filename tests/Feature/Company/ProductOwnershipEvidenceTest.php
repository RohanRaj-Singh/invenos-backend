<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Services\ProductOwnershipEvidence;
use App\Models\Product;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;

/**
 * The ownership migration must build its verdict from every available witness,
 * not only `company_products`, and must report anything it cannot attribute.
 */
class ProductOwnershipEvidenceTest extends CompanyTestCase
{
    private function evidence(): ProductOwnershipEvidence
    {
        return app(ProductOwnershipEvidence::class);
    }

    private function product(array $attributes = []): Product
    {
        static $sequence = 0;
        $sequence++;

        return Product::create(array_merge([
            'organization_id' => $this->organization('EV' . $sequence)->id,
            'name' => 'Evidence Product ' . $sequence,
            'sku' => 'EV-' . $sequence,
            'base_unit_id' => 'piece',
        ], $attributes));
    }

    private function saleWithItem(Product $product, ?int $companyId): int
    {
        $saleId = DB::table('sales')->insertGetId([
            'invoice_number' => 'INV-' . uniqid(),
            'date' => now()->toDateString(),
            'created_by' => 'test',
            'company_id' => $companyId,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('sale_items')->insert([
            'sale_id' => $saleId,
            'product_id' => $product->id,
            'packaging_quantity' => 1,
            'base_unit_quantity' => 1,
            'base_quantity' => 1,
            'unit_price' => 10,
            'total' => 10,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $saleId;
    }

    public function test_a_product_with_sales_but_no_adoption_row_is_assigned_to_the_selling_company(): void
    {
        $product = $this->product();
        $company = $this->company($this->organization('SALEONLY'), 'SALEONLY');

        // Deliberately no company_products row.
        $this->saleWithItem($product, $company->id);

        $row = $this->evidence()->collect($product->id)[$product->id];

        $this->assertSame(ProductOwnershipEvidence::ASSIGN, $row['verdict']);
        $this->assertArrayHasKey($company->id, $row['companies']);
        $this->assertSame([], $row['conflicts']);
    }

    public function test_a_product_with_stock_but_no_adoption_row_is_assigned(): void
    {
        $product = $this->product();
        $company = $this->company($this->organization('STOCKONLY'), 'STOCKONLY');

        DB::table('company_product_stock')->insert([
            'company_id' => $company->id,
            'product_id' => $product->id,
            'stock_quantity' => 4,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $row = $this->evidence()->collect($product->id)[$product->id];

        $this->assertSame(ProductOwnershipEvidence::ASSIGN, $row['verdict']);
        $this->assertArrayHasKey($company->id, $row['companies']);
    }

    public function test_a_product_adopted_by_two_companies_is_marked_for_split(): void
    {
        $product = $this->product();
        $organization = $product->organization;

        foreach (['SPLITA', 'SPLITB'] as $code) {
            $company = $this->company($organization, $code);
            DB::table('company_products')->insert([
                'company_id' => $company->id,
                'product_id' => $product->id,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $row = $this->evidence()->collect($product->id)[$product->id];

        $this->assertSame(ProductOwnershipEvidence::SPLIT, $row['verdict']);
        $this->assertCount(2, $row['companies']);
    }

    public function test_a_product_with_no_evidence_at_all_is_a_template(): void
    {
        $product = $this->product();

        $row = $this->evidence()->collect($product->id)[$product->id];

        $this->assertSame(ProductOwnershipEvidence::TEMPLATE, $row['verdict']);
        $this->assertSame([], $row['companies']);
    }

    public function test_a_price_override_without_operational_evidence_is_a_conflict(): void
    {
        $product = $this->product();
        $company = $this->company($this->organization('OVERRIDE'), 'OVERRIDE');

        $unit = SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 10,
            'is_default' => true,
        ]);

        DB::table('company_selling_unit_prices')->insert([
            'company_id' => $company->id,
            'selling_unit_id' => $unit->id,
            'price' => 12,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $row = $this->evidence()->collect($product->id)[$product->id];

        $this->assertSame(ProductOwnershipEvidence::CONFLICT, $row['verdict']);
        $this->assertNotEmpty($row['conflicts']);
    }

    public function test_a_document_with_no_company_is_a_conflict_not_a_guess(): void
    {
        $product = $this->product();
        $company = $this->company($this->organization('NULLCO'), 'NULLCO');

        // One attributable sale and one sale with no company.
        $this->saleWithItem($product, $company->id);
        $this->saleWithItem($product, null);

        $row = $this->evidence()->collect($product->id)[$product->id];

        $this->assertSame(ProductOwnershipEvidence::CONFLICT, $row['verdict']);
        $this->assertStringContainsString('no company', implode(' ', $row['conflicts']));
    }

    public function test_an_orphaned_sale_item_is_a_conflict(): void
    {
        $product = $this->product();

        // Simulate legacy corruption that predates the FK constraint.
        DB::statement('SET FOREIGN_KEY_CHECKS=0');
        try {
            DB::table('sale_items')->insert([
                'sale_id' => 999999,
                'product_id' => $product->id,
                'packaging_quantity' => 1,
                'base_unit_quantity' => 1,
                'base_quantity' => 1,
                'unit_price' => 10,
                'total' => 10,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } finally {
            DB::statement('SET FOREIGN_KEY_CHECKS=1');
        }

        $row = $this->evidence()->collect($product->id)[$product->id];

        $this->assertSame(ProductOwnershipEvidence::CONFLICT, $row['verdict']);
        $this->assertStringContainsString('no parent document', implode(' ', $row['conflicts']));
    }

    public function test_the_report_command_fails_when_conflicts_exist(): void
    {
        $product = $this->product();
        $company = $this->company($this->organization('RC'), 'RC');
        $this->saleWithItem($product, $company->id);
        $this->saleWithItem($product, null);

        $this->artisan('inventory:ownership-report', ['--product' => $product->id])
            ->assertFailed();
    }

    public function test_the_report_command_succeeds_when_only_clean_verdicts_exist(): void
    {
        $product = $this->product();
        $company = $this->company($this->organization('OK'), 'OK');
        $this->saleWithItem($product, $company->id);

        $this->artisan('inventory:ownership-report', ['--product' => $product->id])
            ->assertSuccessful();
    }
}
