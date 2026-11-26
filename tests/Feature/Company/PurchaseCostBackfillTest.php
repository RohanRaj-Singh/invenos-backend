<?php

namespace Tests\Feature\Company;

use App\Models\Product;
use Illuminate\Support\Facades\DB;

/**
 * The ownership split used to drop the product-level purchase cost on clones.
 * The backfill restores it from the retired original (matched by org + sku), or
 * from the last purchase cost when no original cost exists.
 */
class PurchaseCostBackfillTest extends CompanyTestCase
{
    public function test_restores_purchase_cost_from_the_retired_original(): void
    {
        $organization = $this->organization('PC');
        $company = $this->company($organization, 'PCCO');

        // Retired original (soft-deleted) that produced the clone.
        $original = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Cost Product',
            'sku' => 'PC-1',
            'base_unit_id' => 'piece',
            'default_purchase_cost' => 300,
        ]);
        DB::table('products')->where('id', $original->id)->update(['deleted_at' => now()]);

        // The clone lost its purchase cost.
        $clone = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Cost Product',
            'sku' => 'PC-1',
            'base_unit_id' => 'piece',
        ]);
        $clone->forceFill(['company_id' => $company->id, 'default_purchase_cost' => null])->save();

        $this->artisan('inventory:backfill-purchase-costs')->assertSuccessful();

        $this->assertSame(300.0, (float) $clone->fresh()->default_purchase_cost);
    }

    public function test_falls_back_to_last_purchase_cost_when_no_original_exists(): void
    {
        $organization = $this->organization('PC2');
        $company = $this->company($organization, 'PC2CO');

        $product = Product::create([
            'organization_id' => $organization->id,
            'name' => 'No Original',
            'sku' => 'PC-2',
            'base_unit_id' => 'piece',
        ]);
        $product->forceFill([
            'company_id' => $company->id,
            'default_purchase_cost' => null,
            'last_purchase_cost' => 120,
        ])->save();

        $this->artisan('inventory:backfill-purchase-costs')->assertSuccessful();

        $this->assertSame(120.0, (float) $product->fresh()->default_purchase_cost);
    }

    public function test_does_not_overwrite_an_existing_purchase_cost(): void
    {
        $organization = $this->organization('PC3');
        $company = $this->company($organization, 'PC3CO');

        $original = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Original',
            'sku' => 'PC-3',
            'base_unit_id' => 'piece',
            'default_purchase_cost' => 400,
        ]);
        DB::table('products')->where('id', $original->id)->update(['deleted_at' => now()]);

        $existing = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Existing',
            'sku' => 'PC-3',
            'base_unit_id' => 'piece',
            'default_purchase_cost' => 50,
        ]);
        $existing->forceFill(['company_id' => $company->id])->save();

        $this->artisan('inventory:backfill-purchase-costs')->assertSuccessful();

        $this->assertSame(50.0, (float) $existing->fresh()->default_purchase_cost);
    }
}
