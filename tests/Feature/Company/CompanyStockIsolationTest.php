<?php

namespace Tests\Feature\Company;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Settings\Services\CompanySettingService;
use App\Models\Product;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Stock belongs to a company-owned product. Two companies hold independent
 * products (which may share a SKU), each with its own stock and status.
 */
class CompanyStockIsolationTest extends CompanyTestCase
{
    private function productFor($company, string $sku): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => "Stock Product {$sku}",
            'sku' => $sku,
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'low_stock_threshold' => 5,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        return $product;
    }

    public function test_negative_stock_permission_is_company_specific(): void
    {
        $organization = $this->organization('STOCK');
        $companyA = $this->company($organization, 'COA');
        $companyB = $this->company($organization, 'COB');

        $productA = $this->productFor($companyA, 'NEG-STOCK-A');
        $productB = $this->productFor($companyB, 'NEG-STOCK-B');
        $productA->forceFill(['allow_negative_stock' => null])->save();
        $productB->forceFill(['allow_negative_stock' => null])->save();

        app(CompanySettingService::class)->update($companyA, [
            'inventory' => ['allow_negative_stock' => true],
        ]);

        app(CompanyContext::class)->set($companyA, collect([$companyA]), CompanyRole::Admin);
        app(InventoryService::class)->recordSale(
            productId: $productA->id,
            quantity: 3,
            reference: 'NEG-A',
        );

        $this->assertDatabaseHas('company_product_stock', [
            'company_id' => $companyA->id,
            'product_id' => $productA->id,
            'stock_quantity' => -3,
        ]);

        app(CompanyContext::class)->set($companyB, collect([$companyB]), CompanyRole::Admin);

        $this->expectException(\InvalidArgumentException::class);
        app(InventoryService::class)->recordSale(
            productId: $productB->id,
            quantity: 1,
            reference: 'NEG-B',
        );
    }

    public function test_stock_is_company_specific_across_reads_and_reports(): void
    {
        $organization = $this->organization('STOCK');
        $companyA = $this->company($organization, 'COA');
        $companyB = $this->company($organization, 'COB');

        $userA = $this->user();
        $this->member($userA, $companyA, CompanyRole::Admin);
        $userB = $this->user();
        $this->member($userB, $companyB, CompanyRole::Admin);

        $productA = $this->productFor($companyA, 'STOCK-A');
        $productB = $this->productFor($companyB, 'STOCK-B');

        $this->actingInCompany($userA, $companyA)
            ->post('/inventory/adjust', [
                'product_id' => $productA->id,
                'type' => 'adjustment',
                'quantity' => 20,
            ])
            ->assertRedirect();

        $this->actingInCompany($userB, $companyB)
            ->post('/inventory/adjust', [
                'product_id' => $productB->id,
                'type' => 'adjustment',
                'quantity' => 4,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('company_product_stock', [
            'company_id' => $companyA->id,
            'product_id' => $productA->id,
            'stock_quantity' => 20,
            'status' => 'in-stock',
        ]);
        $this->assertDatabaseHas('company_product_stock', [
            'company_id' => $companyB->id,
            'product_id' => $productB->id,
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

        // Company B cannot reach company A's product by id.
        $this->actingInCompany($userB, $companyB)
            ->get("/inventory/product/{$productA->id}")
            ->assertNotFound();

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
