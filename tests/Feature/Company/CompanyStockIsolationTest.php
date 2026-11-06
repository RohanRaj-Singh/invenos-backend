<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

class CompanyStockIsolationTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_stock_is_company_specific_across_reads_and_reports(): void
    {
        $organization = $this->organization('STOCK');
        $companyA = $this->company($organization, 'COA');
        $companyB = $this->company($organization, 'COB');

        $userA = $this->user();
        $this->member($userA, $companyA, CompanyRole::Admin);
        $userB = $this->user();
        $this->member($userB, $companyB, CompanyRole::Admin);

        $product = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Shared Stock Product',
            'sku' => 'SHARED-STOCK-1',
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'low_stock_threshold' => 5,
        ]);

        $this->actingInCompany($userA, $companyA)
            ->post('/inventory/adjust', [
                'product_id' => $product->id,
                'type' => 'adjustment',
                'quantity' => 20,
            ])
            ->assertRedirect();

        $this->actingInCompany($userB, $companyB)
            ->post('/inventory/adjust', [
                'product_id' => $product->id,
                'type' => 'adjustment',
                'quantity' => 4,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('company_product_stock', [
            'company_id' => $companyA->id,
            'product_id' => $product->id,
            'stock_quantity' => 20,
            'status' => 'in-stock',
        ]);
        $this->assertDatabaseHas('company_product_stock', [
            'company_id' => $companyB->id,
            'product_id' => $product->id,
            'stock_quantity' => 4,
            'status' => 'low-stock',
        ]);

        $this->actingInCompany($userA, $companyA)
            ->get('/inventory')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('products.0.stock_quantity', 20)
                ->where('products.0.status', 'in-stock'));

        $this->actingInCompany($userB, $companyB)
            ->get('/inventory')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('products.0.stock_quantity', 4)
                ->where('products.0.status', 'low-stock'));

        $this->actingInCompany($userA, $companyA)
            ->get("/inventory/product/{$product->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('product.stock_quantity', 20)
                ->where('product.status', 'in-stock'));

        $this->actingInCompany($userB, $companyB)
            ->get("/inventory/product/{$product->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('product.stock_quantity', 4)
                ->where('product.status', 'low-stock'));

        $this->actingInCompany($userA, $companyA)
            ->get('/reports/stock?date_from=2026-01-01&date_to=2026-12-31')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('report.summary.total_stock', 20)
                ->where('report.summary.low_stock', 0));

        $this->actingInCompany($userB, $companyB)
            ->get('/reports/stock?date_from=2026-01-01&date_to=2026-12-31')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('report.summary.total_stock', 4)
                ->where('report.summary.low_stock', 1));
    }
}
