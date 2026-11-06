<?php

namespace Tests\Feature\Foundation;

use App\Models\Product;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Company\CompanyTestCase;

class ProductSkuScopeTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_same_sku_is_allowed_across_organizations(): void
    {
        $organizationA = $this->organization('SKUA');
        $organizationB = $this->organization('SKUB');

        Product::create([
            'organization_id' => $organizationA->id,
            'name' => 'A',
            'sku' => 'SAME-SKU',
            'base_unit_id' => 'piece',
        ]);
        Product::create([
            'organization_id' => $organizationB->id,
            'name' => 'B',
            'sku' => 'SAME-SKU',
            'base_unit_id' => 'piece',
        ]);

        $this->assertDatabaseCount('products', 2);
    }

    public function test_same_sku_in_one_organization_is_rejected(): void
    {
        $organization = $this->organization('SKUC');

        Product::create([
            'organization_id' => $organization->id,
            'name' => 'A',
            'sku' => 'DUPLICATE-SKU',
            'base_unit_id' => 'piece',
        ]);

        $this->expectException(QueryException::class);

        Product::create([
            'organization_id' => $organization->id,
            'name' => 'B',
            'sku' => 'DUPLICATE-SKU',
            'base_unit_id' => 'piece',
        ]);
    }
}
