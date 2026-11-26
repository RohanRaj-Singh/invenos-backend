<?php

namespace Tests\Feature\Foundation;

use App\Models\Product;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Company\CompanyTestCase;

/**
 * SKU uniqueness follows product ownership: per company, not per organization.
 * Two companies are independent and may each hold the same SKU.
 */
class ProductSkuScopeTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_same_sku_is_allowed_across_companies(): void
    {
        $organization = $this->organization('SKUA');
        $companyA = $this->company($organization, 'SKUCOA');
        $companyB = $this->company($organization, 'SKUCOB');

        foreach ([$companyA, $companyB] as $company) {
            $product = Product::create([
                'organization_id' => $organization->id,
                'name' => $company->code,
                'sku' => 'SAME-SKU',
                'base_unit_id' => 'piece',
            ]);
            $product->forceFill(['company_id' => $company->id])->save();
        }

        $this->assertDatabaseCount('products', 2);
    }

    public function test_same_sku_within_one_company_is_rejected(): void
    {
        $organization = $this->organization('SKUC');
        $company = $this->company($organization, 'SKUCOC');

        $first = Product::create([
            'organization_id' => $organization->id,
            'name' => 'A',
            'sku' => 'DUPLICATE-SKU',
            'base_unit_id' => 'piece',
        ]);
        $first->forceFill(['company_id' => $company->id])->save();

        $this->expectException(QueryException::class);

        $second = Product::create([
            'organization_id' => $organization->id,
            'name' => 'B',
            'sku' => 'DUPLICATE-SKU',
            'base_unit_id' => 'piece',
        ]);
        $second->forceFill(['company_id' => $company->id])->save();
    }
}
