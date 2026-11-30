<?php

namespace Tests\Feature\Company;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Products\Services\ProductQuantityService;
use App\Domains\Products\Services\ProductService;
use App\Models\Product;
use Illuminate\Validation\ValidationException;

class ProductUnitChangeTest extends CompanyTestCase
{
    private function product($organization, $company, string $sku, string $baseUnit = 'piece'): Product
    {
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $product = Product::create([
            'organization_id' => $organization->id,
            'company_id' => $company->id,
            'name' => "Unit Product {$sku}",
            'sku' => $sku,
            'base_unit_id' => $baseUnit,
            'track_inventory' => true,
            'stock_quantity' => 0,
        ]);

        $product->sellingUnits()->create([
            'name' => $baseUnit === 'kg' ? 'KG' : 'Piece',
            'unit_id' => $baseUnit,
            'quantity' => 1,
            'sale_price' => 0,
            'is_default' => true,
        ]);

        return $product->fresh();
    }

    public function test_changing_base_unit_drops_units_from_the_old_unit_system(): void
    {
        $organization = $this->organization('UNIT');
        $company = $this->company($organization, 'UNITCO');
        $product = $this->product($organization, $company, 'UNIT-1', 'piece');

        app(ProductService::class)->update($product->id, ['base_unit_id' => 'kg']);

        $options = app(ProductQuantityService::class)->options($product->fresh());
        $names = array_column($options, 'unit_name');

        $this->assertContains('Kilogram (kg)', $names);
        $this->assertContains('Gram (g)', $names);
        $this->assertNotContains('Piece', $names);
        $this->assertNotContains('Piece', array_column($options, 'unit_id'));
    }

    public function test_stale_piece_selling_unit_is_not_offered_after_unit_change(): void
    {
        $organization = $this->organization('UNIT2');
        $company = $this->company($organization, 'UNIT2CO');
        $product = $this->product($organization, $company, 'UNIT-2', 'piece');

        // Simulate the legacy state: base unit moved to kg but the old Piece
        // selling unit row survived.
        $product->forceFill(['base_unit_id' => 'kg'])->save();

        $options = app(ProductQuantityService::class)->options($product->fresh());

        $this->assertNotContains('Piece', array_column($options, 'unit_name'));
    }

    public function test_sub_unit_quantity_survives_normalization(): void
    {
        $organization = $this->organization('UNIT3');
        $company = $this->company($organization, 'UNIT3CO');
        $product = $this->product($organization, $company, 'UNIT-3', 'kg');

        $gramKey = collect(app(ProductQuantityService::class)->options($product))
            ->firstWhere('unit_name', 'Gram (g)')['unit_key'];

        $normalized = app(ProductQuantityService::class)->normalize($product, 1, $gramKey);

        $this->assertSame(0.001, $normalized['stock_quantity']);
    }

    public function test_one_gram_can_be_stocked_and_kept(): void
    {
        $organization = $this->organization('UNIT4');
        $company = $this->company($organization, 'UNIT4CO');
        $product = $this->product($organization, $company, 'UNIT-4', 'kg');

        app(InventoryService::class)->recordOpeningStock($product->id, 0.001, 500);

        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $this->assertSame(0.001, (float) Product::forCompany($company->id)->find($product->id)->stock_quantity);
    }

    public function test_unit_change_is_blocked_while_stock_exists(): void
    {
        $organization = $this->organization('UNIT5');
        $company = $this->company($organization, 'UNIT5CO');
        $product = $this->product($organization, $company, 'UNIT-5', 'piece');

        app(InventoryService::class)->recordOpeningStock($product->id, 5, 10);
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $user = $this->user('salesman');
        $this->member($user, $company, CompanyRole::Admin);

        $this->actingInCompany($user, $company)
            ->put("/inventory/product/{$product->id}", [
                'name' => $product->name,
                'sku' => $product->sku,
                'base_unit_id' => 'kg',
            ])
            ->assertSessionHasErrors('base_unit_id');

        $this->assertSame('piece', $product->fresh()->base_unit_id);
    }

    public function test_unit_change_is_allowed_when_stock_is_empty(): void
    {
        $organization = $this->organization('UNIT6');
        $company = $this->company($organization, 'UNIT6CO');
        $product = $this->product($organization, $company, 'UNIT-6', 'piece');

        $user = $this->user('salesman');
        $this->member($user, $company, CompanyRole::Admin);

        $this->actingInCompany($user, $company)
            ->put("/inventory/product/{$product->id}", [
                'name' => $product->name,
                'sku' => $product->sku,
                'base_unit_id' => 'kg',
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame('kg', $product->fresh()->base_unit_id);
    }
}
