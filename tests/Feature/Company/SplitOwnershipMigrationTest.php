<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Services\ProductOwnershipEvidence;
use App\Models\Product;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;

/**
 * The split migration must give each company its own product row and re-point
 * that company's history at it — including the selling unit, which has no FK.
 */
class SplitOwnershipMigrationTest extends CompanyTestCase
{
    private function sharedProduct(): array
    {
        $organization = $this->organization('SPL');
        $companyA = $this->company($organization, 'SPLA');
        $companyB = $this->company($organization, 'SPLB');

        $product = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Shared Suit',
            'sku' => 'SUIT-1',
            'base_unit_id' => 'piece',
            'default_purchase_cost' => 250,
        ]);

        $unit = SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);

        foreach ([$companyA, $companyB] as $company) {
            DB::table('company_products')->insert([
                'company_id' => $company->id,
                'product_id' => $product->id,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('company_product_stock')->insert([
                'company_id' => $company->id,
                'product_id' => $product->id,
                'stock_quantity' => 5,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return [$organization, $companyA, $companyB, $product, $unit];
    }

    private function sale(Product $product, SellingUnit $unit, ?int $companyId, float $price): int
    {
        $saleId = DB::table('sales')->insertGetId([
            'invoice_number' => 'INV-' . uniqid(),
            'date' => now()->toDateString(),
            'created_by' => 'test',
            'company_id' => $companyId,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $itemId = DB::table('sale_items')->insertGetId([
            'sale_id' => $saleId,
            'product_id' => $product->id,
            'selling_unit_id' => $unit->id,
            'packaging_quantity' => 1,
            'base_unit_quantity' => 1,
            'base_quantity' => 1,
            'unit_price' => $price,
            'total' => $price,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $itemId;
    }

    public function test_split_gives_each_company_its_own_product_and_history(): void
    {
        [$organization, $companyA, $companyB, $product, $unit] = $this->sharedProduct();

        $itemA = $this->sale($product, $unit, $companyA->id, 100);
        $itemB = $this->sale($product, $unit, $companyB->id, 100);

        // A price override for company B only.
        $companyBPrice = DB::table('company_selling_unit_prices')->insertGetId([
            'company_id' => $companyB->id,
            'selling_unit_id' => $unit->id,
            'price' => 175,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->artisan('inventory:migrate-ownership', ['--product' => $product->id])
            ->assertSuccessful();

        $cloneA = Product::withoutGlobalScopes()->where('company_id', $companyA->id)->where('sku', 'SUIT-1')->firstOrFail();
        $cloneB = Product::withoutGlobalScopes()->where('company_id', $companyB->id)->where('sku', 'SUIT-1')->firstOrFail();

        $this->assertNotSame($cloneA->id, $cloneB->id);
        $this->assertSame($organization->id, $cloneA->organization_id);

        // Product-level purchase cost survives the split on every clone.
        $this->assertSame(250.0, (float) $cloneA->default_purchase_cost);
        $this->assertSame(250.0, (float) $cloneB->default_purchase_cost);

        // Original row became the template.
        $this->assertNotNull($product->fresh()->deleted_at);
        $this->assertDatabaseHas('product_templates', [
            'organization_id' => $organization->id,
            'sku' => 'SUIT-1',
        ]);

        // Each company's history now points at its own product.
        $this->assertDatabaseHas('sale_items', ['id' => $itemA, 'product_id' => $cloneA->id]);
        $this->assertDatabaseHas('sale_items', ['id' => $itemB, 'product_id' => $cloneB->id]);

        // The selling unit on each sale was remapped to the clone's unit.
        $unitA = SellingUnit::where('product_id', $cloneA->id)->firstOrFail();
        $unitB = SellingUnit::where('product_id', $cloneB->id)->firstOrFail();
        $this->assertSame($unitA->id, (int) DB::table('sale_items')->where('id', $itemA)->value('selling_unit_id'));
        $this->assertSame($unitB->id, (int) DB::table('sale_items')->where('id', $itemB)->value('selling_unit_id'));

        // Stock follows the split.
        $this->assertDatabaseHas('company_product_stock', ['company_id' => $companyA->id, 'product_id' => $cloneA->id]);
        $this->assertDatabaseHas('company_product_stock', ['company_id' => $companyB->id, 'product_id' => $cloneB->id]);

        // Company B's override became its own unit price; company A keeps the default.
        $this->assertEquals(100.0, (float) $unitA->sale_price);
        $this->assertEquals(175.0, (float) $unitB->sale_price);

        // The override row followed the clone's unit.
        $this->assertSame($unitB->id, (int) DB::table('company_selling_unit_prices')->where('id', $companyBPrice)->value('selling_unit_id'));

        // Verification passes after the split.
        $this->artisan('inventory:verify-ownership')->assertSuccessful();
    }

    public function test_single_owner_product_is_assigned_without_repointing(): void
    {
        $organization = $this->organization('ASSIGN');
        $company = $this->company($organization, 'ASSIGNED');

        $product = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Single Owner',
            'sku' => 'SINGLE-1',
            'base_unit_id' => 'piece',
        ]);

        $unit = SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 50,
            'is_default' => true,
        ]);

        DB::table('company_products')->insert([
            'company_id' => $company->id,
            'product_id' => $product->id,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $itemId = $this->sale($product, $unit, $company->id, 50);

        $this->artisan('inventory:migrate-ownership', ['--product' => $product->id])->assertSuccessful();

        $this->assertSame($company->id, (int) $product->fresh()->company_id);
        $this->assertNull($product->fresh()->deleted_at);
        // No clone and no repointing: history still points at the original.
        $this->assertDatabaseHas('sale_items', ['id' => $itemId, 'product_id' => $product->id]);
        $this->assertSame(1, Product::withoutGlobalScopes()->where('organization_id', $organization->id)->count());
    }

    public function test_template_product_is_converted_and_retired(): void
    {
        $product = Product::create([
            'organization_id' => $this->organization('TPL')->id,
            'name' => 'Catalog Only',
            'sku' => 'CATALOG-1',
            'base_unit_id' => 'piece',
        ]);

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 0,
            'is_default' => true,
        ]);

        $this->artisan('inventory:migrate-ownership', ['--product' => $product->id])->assertSuccessful();

        $this->assertDatabaseHas('product_templates', ['sku' => 'CATALOG-1']);
        $this->assertNotNull($product->fresh()->deleted_at);
        $this->assertDatabaseHas('product_template_selling_units', [
            'template_id' => DB::table('product_templates')->where('sku', 'CATALOG-1')->value('id'),
            'name' => 'Piece',
        ]);
    }

    public function test_migration_refuses_to_run_with_conflicts(): void
    {
        $product = Product::create([
            'organization_id' => $this->organization('CONF')->id,
            'name' => 'Conflicted',
            'sku' => 'CONF-1',
            'base_unit_id' => 'piece',
        ]);

        $company = $this->company($this->organization('CONF2'), 'CONF2');
        $unit = SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 0,
            'is_default' => true,
        ]);

        $this->sale($product, $unit, $company->id, 10);
        // A sale with no company creates a conflict.
        $this->sale($product, $unit, null, 10);

        $this->artisan('inventory:migrate-ownership', ['--product' => $product->id])
            ->assertFailed();

        $this->assertNull($product->fresh()->company_id);
    }

    public function test_dry_run_writes_nothing(): void
    {
        [$organization, $companyA, $companyB, $product] = $this->sharedProduct();

        $before = Product::withoutGlobalScopes()->count();

        $this->artisan('inventory:migrate-ownership', ['--product' => $product->id, '--dry-run' => true])
            ->assertSuccessful();

        $this->assertSame($before, Product::withoutGlobalScopes()->count());
        $this->assertNull($product->fresh()->company_id);
        $this->assertNull($product->fresh()->deleted_at);
    }
}
