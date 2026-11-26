<?php

namespace Tests\Feature\Products;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Products\DTOs\CreateProductData;
use App\Domains\Products\Services\ProductService;
use App\Models\ProductUnit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Company\CompanyTestCase;

class ProductUnitConfigurationTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_packaging_and_selling_unit_prices_survive_create_and_update(): void
    {
        $organization = $this->organization('UNIT');
        $company = $this->company($organization, 'UNIT-A');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $piece = ProductUnit::where('name', 'Piece')->firstOrFail();
        $box = ProductUnit::where('name', 'Box')->firstOrFail();

        $product = app(ProductService::class)->create(new CreateProductData(
            name: 'Boxed Product',
            sku: 'UNIT-1',
            barcode: null,
            categoryId: null,
            description: 'Preserve this description',
            baseUnitId: 'piece',
            trackInventory: true,
            lowStockThreshold: 5,
            stockQuantity: 0,
            defaultPurchaseCost: null,
            supplierName: null,
            location: null,
            createdBy: 'test',
            sellingUnits: [
                ['name' => 'Piece', 'unit_id' => 'piece', 'quantity' => 1, 'sale_price' => 10, 'is_default' => true, 'product_unit_id' => $piece->id],
                ['name' => 'Box', 'unit_id' => 'box', 'quantity' => 12, 'sale_price' => 120, 'is_default' => false, 'product_unit_id' => $box->id],
            ],
            packaging: [
                ['container_unit_id' => $box->id, 'contains_unit_id' => $piece->id, 'quantity' => 12, 'level' => 1],
            ],
        ));

        $this->assertSame(1, $product->packaging()->count());
        $this->assertSame(2, $product->sellingUnits()->count());
        $this->assertSame('Preserve this description', $product->description);
        $this->assertDatabaseHas('selling_units', [
            'product_id' => $product->id,
            'name' => 'Box',
            'sale_price' => 120,
        ]);

        app(ProductService::class)->update($product->id, [
            'name' => 'Boxed Product Updated',
            'description' => 'Updated description',
            'packaging' => [
                ['container_unit_id' => $box->id, 'contains_unit_id' => $piece->id, 'quantity' => 12, 'level' => 1],
            ],
            'selling_units' => [
                ['name' => 'Piece', 'unit_id' => 'piece', 'quantity' => 1, 'sale_price' => 15, 'is_default' => true, 'product_unit_id' => $piece->id],
                ['name' => 'Box', 'unit_id' => 'box', 'quantity' => 12, 'sale_price' => 150, 'is_default' => false, 'product_unit_id' => $box->id],
            ],
        ], recalculateStatus: false);

        $product->refresh();
        $this->assertSame('Updated description', $product->description);
        $this->assertSame(2, $product->sellingUnits()->count());
        $this->assertDatabaseHas('selling_units', [
            'product_id' => $product->id,
            'name' => 'Box',
            'sale_price' => 150,
        ]);
        $this->assertDatabaseHas('selling_units', [
            'product_id' => $product->id,
            'name' => 'Piece',
            'sale_price' => 15,
        ]);
    }

    public function test_product_unit_lookup_is_available_to_authenticated_catalog_users(): void
    {
        $user = $this->user();
        $this->actingAs($user)
            ->get('/inventory/product-units')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['data' => [['id', 'name']]]);
    }
}
