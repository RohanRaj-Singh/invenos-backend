<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Product;
use App\Models\SellingUnit;

/**
 * Products are company-owned. Editing one company's product — name, SKU or
 * price — must never touch another company's product, even when they share a
 * SKU (they were cloned from the same template).
 */
class CompanyPriceIsolationTest extends CompanyTestCase
{
    private function productFor($company, string $sku, string $name = 'Shared Suit', float $price = 100): array
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => $name,
            'sku' => $sku,
            'base_unit_id' => 'piece',
            'stock_quantity' => 10,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        $unit = SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => $price,
            'is_default' => true,
        ]);

        return [$product, $unit];
    }

    private function admin($company)
    {
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        return $user;
    }

    public function test_editing_a_company_product_does_not_touch_another_company(): void
    {
        $organization = $this->organization('PRICE');
        $companyA = $this->company($organization, 'PRICEA');
        $companyB = $this->company($organization, 'PRICEB');

        [$productA, $unitA] = $this->productFor($companyA, 'SUIT-1');
        [$productB, $unitB] = $this->productFor($companyB, 'SUIT-1');

        $userA = $this->admin($companyA);

        $this->actingInCompany($userA, $companyA)
            ->put("/inventory/product/{$productA->id}", [
                'name' => 'Renamed By A',
                'sku' => 'SUIT-1',
                'base_unit_id' => 'piece',
                'selling_units' => [[
                    'name' => 'Piece',
                    'unit_id' => 'piece',
                    'quantity' => 1,
                    'sale_price' => 175,
                    'is_default' => true,
                ]],
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertSame('Renamed By A', $productA->fresh()->name);
        $this->assertEquals(175.0, (float) $unitA->fresh()->sale_price);

        // Company B is untouched.
        $this->assertSame('Shared Suit', $productB->fresh()->name);
        $this->assertEquals(100.0, (float) $unitB->fresh()->sale_price);
    }

    public function test_a_company_cannot_reach_another_company_product_by_id(): void
    {
        $organization = $this->organization('PRICE2');
        $companyA = $this->company($organization, 'PRICE2A');
        $companyB = $this->company($organization, 'PRICE2B');

        [$productA] = $this->productFor($companyA, 'SUIT-A');
        [$productB] = $this->productFor($companyB, 'SUIT-B');

        $userB = $this->admin($companyB);

        $this->actingInCompany($userB, $companyB)
            ->get("/inventory/product/{$productA->id}")
            ->assertNotFound();

        $this->actingInCompany($userB, $companyB)
            ->put("/inventory/product/{$productA->id}", [
                'name' => 'Hijack',
                'sku' => 'HIJACK',
                'base_unit_id' => 'piece',
            ])
            ->assertNotFound();

        $this->assertSame('Shared Suit', $productA->fresh()->name);
    }

    public function test_pos_uses_the_company_own_price(): void
    {
        $organization = $this->organization('PRICE3');
        $companyA = $this->company($organization, 'PRICE3A');

        [$productA] = $this->productFor($companyA, 'SUIT-POS', 'Pos Suit', 250);
        $userA = $this->admin($companyA);

        $response = $this->actingInCompany($userA, $companyA)
            ->getJson('/sales/pos/products?q=Pos Suit');

        $response->assertOk();
        $this->assertSame(250.0, (float) $response->json('products.0.selling_units.0.sale_price'));
    }
}
