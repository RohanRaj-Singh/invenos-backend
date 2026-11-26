<?php

namespace Tests\Feature\Products;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Product;
use App\Models\SellingUnit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class InventoryStatusFilterTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_stock_status_filters_are_company_scoped(): void
    {
        [$company, $user] = $this->scenario();

        $this->product($company, 'IN-1', 'In Stock Product', 10, true);
        $this->product($company, 'LOW-1', 'Low Stock Product', 2, true);
        $this->product($company, 'OUT-1', 'Out Of Stock Product', 0, true);

        $this->actingInCompany($user, $company)
            ->get('/inventory?status=in-stock')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('products', 1)
                ->where('products.0.sku', 'IN-1'));

        $this->actingInCompany($user, $company)
            ->get('/inventory?status=low-stock')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('products', 1)->where('products.0.sku', 'LOW-1'));

        $this->actingInCompany($user, $company)
            ->get('/inventory?status=out-of-stock')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('products', 1)->where('products.0.sku', 'OUT-1'));
    }

    public function test_not_tracked_is_its_own_status(): void
    {
        [$company, $user] = $this->scenario();

        $this->product($company, 'TRACKED-1', 'Tracked Product', 10, true);
        $this->product($company, 'SERVICE-1', 'Service Product', 0, false);

        $this->actingInCompany($user, $company)
            ->get('/inventory?status=not-tracked')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('products', 1)
                ->where('products.0.sku', 'SERVICE-1'));

        // A tracked stock filter must never return the untracked product.
        $this->actingInCompany($user, $company)
            ->get('/inventory?status=in-stock')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('products', 1)
                ->where('products.0.sku', 'TRACKED-1'));
    }

    public function test_stock_status_filters_by_stock_only(): void
    {
        [$company, $user] = $this->scenario();

        $this->product($company, 'ACTIVE-1', 'Active Out', 0, true);
        $this->product($company, 'HEALTHY-1', 'Healthy', 50, true);

        $this->actingInCompany($user, $company)
            ->get('/inventory?status=out-of-stock')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('products', 1)
                ->where('products.0.sku', 'ACTIVE-1'));
    }

    public function test_products_owned_by_another_company_never_appear(): void
    {
        [$company, $user] = $this->scenario();
        $otherCompany = $this->company($company->organization, 'FILTERB');

        $foreign = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Other Company Product',
            'sku' => 'FOREIGN-1',
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'track_inventory' => true,
        ]);
        $foreign->forceFill(['company_id' => $otherCompany->id])->save();

        foreach (['all', 'out-of-stock', 'not-tracked', 'in-stock'] as $status) {
            $this->actingInCompany($user, $company)
                ->get("/inventory?status={$status}")
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page->has('products', 0));
        }
    }

    public function test_search_and_pagination_follow_the_filtered_set(): void
    {
        [$company, $user] = $this->scenario();

        for ($i = 1; $i <= 30; $i++) {
            $this->product($company, "PAGE-{$i}", "Paged Product {$i}", 0, true);
        }

        $this->actingInCompany($user, $company)
            ->get('/inventory?status=out-of-stock&per_page=10')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('products', 10)
                ->where('meta.total', 30)
                ->where('meta.last_page', 3));

        $this->actingInCompany($user, $company)
            ->get('/inventory?search=Paged Product 7')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('meta.total', 1));
    }

    private function scenario(): array
    {
        $organization = $this->organization('FILTER');
        $company = $this->company($organization, 'FILTERA');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);

        return [$company, $user];
    }

    private function product(
        \App\Models\Company $company,
        string $sku,
        string $name,
        float $stock,
        bool $track,
    ): Product {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => $name,
            'sku' => $sku,
            'base_unit_id' => 'piece',
            'stock_quantity' => $stock,
            'low_stock_threshold' => 5,
            'track_inventory' => $track,
            'status' => $stock <= 0 ? 'out-of-stock' : ($stock <= 5 ? 'low-stock' : 'in-stock'),
        ]);

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);

        $this->adopt($company, $product);

        // Adoption alone does not create stock; mirror the fixture's expectation
        // into the company stock row the same way a real movement would.
        if ($track) {
            \App\Models\CompanyProductStock::create([
                'company_id' => $company->id,
                'product_id' => $product->id,
                'stock_quantity' => $stock,
                'status' => $product->status,
            ]);
        }

        return $product;
    }
}
