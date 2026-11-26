<?php

namespace Tests\Feature\Products;

use App\Models\Category;
use App\Models\Product;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Playwright runs can leave "E2E Category <timestamp>" rows behind. The purge
 * removes only unreferenced ones and never touches real categories.
 */
class PurgeE2eArtifactsTest extends CompanyTestCase
{
    public function test_removes_unreferenced_e2e_categories_and_keeps_real_ones(): void
    {
        $organization = $this->organization('E2E');

        $e2e = Category::create([
            'organization_id' => $organization->id,
            'name' => 'E2E Category 1794947724229',
        ]);
        $real = Category::create([
            'organization_id' => $organization->id,
            'name' => 'Beverages',
        ]);

        $this->artisan('invenos:purge-e2e-artifacts')->assertSuccessful();

        $this->assertDatabaseMissing('product_categories', ['id' => $e2e->id]);
        $this->assertDatabaseHas('product_categories', ['id' => $real->id]);
    }

    public function test_keeps_an_e2e_category_that_a_product_references(): void
    {
        $organization = $this->organization('E2E2');

        $e2e = Category::create([
            'organization_id' => $organization->id,
            'name' => 'E2E Category 1795120143380',
        ]);

        Product::create([
            'organization_id' => $organization->id,
            'name' => 'Referencing Product',
            'sku' => 'REF-1',
            'base_unit_id' => 'piece',
            'category_id' => $e2e->id,
        ]);

        $this->artisan('invenos:purge-e2e-artifacts')->assertSuccessful();

        $this->assertDatabaseHas('product_categories', ['id' => $e2e->id]);
    }
}
