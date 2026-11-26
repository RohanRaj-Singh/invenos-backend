<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Product;

class DashboardStockIsolationTest extends CompanyTestCase
{
    private function productFor($company, string $sku): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => "Dashboard Product {$sku}",
            'sku' => $sku,
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'low_stock_threshold' => 5,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        return $product;
    }

    public function test_dashboard_low_stock_is_company_specific(): void
    {
        $organization = $this->organization('DASH');
        $companyA = $this->company($organization, 'DASHA');
        $companyB = $this->company($organization, 'DASHB');

        $userA = $this->user();
        $this->member($userA, $companyA, CompanyRole::Admin);
        $userB = $this->user();
        $this->member($userB, $companyB, CompanyRole::Admin);

        $productA = $this->productFor($companyA, 'DASH-A');
        $productB = $this->productFor($companyB, 'DASH-B');

        $this->actingInCompany($userA, $companyA)
            ->getJson('/api/dashboard/metrics')
            ->assertOk()
            ->assertJsonPath('low_stock_items', 0);

        $this->actingInCompany($userA, $companyA)
            ->post('/inventory/adjust', [
                'product_id' => $productA->id,
                'type' => 'adjustment',
                'quantity' => 2,
            ])
            ->assertRedirect();

        $this->actingInCompany($userB, $companyB)
            ->post('/inventory/adjust', [
                'product_id' => $productB->id,
                'type' => 'adjustment',
                'quantity' => 20,
            ])
            ->assertRedirect();

        $this->actingInCompany($userA, $companyA)
            ->getJson('/api/dashboard/metrics')
            ->assertOk()
            ->assertJsonPath('low_stock_items', 1);

        $this->actingInCompany($userB, $companyB)
            ->getJson('/api/dashboard/metrics')
            ->assertOk()
            ->assertJsonPath('low_stock_items', 0);

        $this->actingInCompany($userA, $companyA)
            ->post('/inventory/adjust', [
                'product_id' => $productA->id,
                'type' => 'adjustment',
                'quantity' => 20,
            ])
            ->assertRedirect();

        $this->actingInCompany($userA, $companyA)
            ->getJson('/api/dashboard/metrics')
            ->assertOk()
            ->assertJsonPath('low_stock_items', 0);

        $this->actingInCompany($userB, $companyB)
            ->getJson('/api/dashboard/metrics')
            ->assertOk()
            ->assertJsonPath('low_stock_items', 0);
    }
}
