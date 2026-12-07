<?php

namespace Tests\Feature\Products;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Product;
use App\Models\SellingUnit;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Inline product creation from POS and Purchase Bill. A cashier must be able to
 * create a missing product mid-sale without inventing a SKU or leaving the bill.
 */
class InlineProductCreationTest extends CompanyTestCase
{
    private function admin($company)
    {
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        return $admin;
    }

    public function test_a_name_only_product_is_created_with_a_generated_sku(): void
    {
        $organization = $this->organization('INP');
        $company = $this->company($organization, 'INPCO');
        $admin = $this->admin($company);

        $this->actingInCompany($admin, $company)
            ->postJson('/inventory', [
                'name' => 'Inline Widget',
                'base_unit_id' => 'piece',
            ])
            ->assertCreated()
            ->assertJsonPath('product.name', 'Inline Widget');

        $product = Product::forCompany($company->id)->where('name', 'Inline Widget')->firstOrFail();
        $this->assertNotEmpty($product->sku, 'the server derives the SKU');

        // A default unit always exists so the caller can price a line immediately.
        $this->assertSame(1, $product->sellingUnits()->count());
        $this->assertTrue((bool) $product->sellingUnits()->first()->is_default);
    }

    public function test_inline_creation_never_moves_stock(): void
    {
        $organization = $this->organization('INP2');
        $company = $this->company($organization, 'INP2CO');
        $admin = $this->admin($company);

        $this->actingInCompany($admin, $company)
            ->postJson('/inventory', [
                'name' => 'Stockless Widget',
                'base_unit_id' => 'piece',
            ])
            ->assertCreated();

        $product = Product::forCompany($company->id)->where('name', 'Stockless Widget')->firstOrFail();
        $this->assertSame(0.0, (float) $product->stock_quantity);
    }

    public function test_the_response_carries_everything_the_cart_needs(): void
    {
        $organization = $this->organization('INP3');
        $company = $this->company($organization, 'INP3CO');
        $admin = $this->admin($company);

        $response = $this->actingInCompany($admin, $company)->postJson('/inventory', [
            'name' => 'Priced Widget',
            'base_unit_id' => 'piece',
            'selling_units' => [
                ['name' => 'Piece', 'quantity' => 1, 'sale_price' => 250, 'is_default' => true],
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('product.base_unit_id', 'piece');

        $unit = $response->json('product.selling_units.0');
        $this->assertSame('Piece', $unit['name']);
        $this->assertSame(250.0, (float) $unit['sale_price']);
        $this->assertSame(1.0, (float) $unit['quantity']);
        $this->assertArrayHasKey('unit_id', $unit, 'POS needs unit_id to resolve custom units');
    }

    public function test_a_validation_failure_answers_json_not_a_redirect(): void
    {
        $organization = $this->organization('INP4');
        $company = $this->company($organization, 'INP4CO');
        $admin = $this->admin($company);

        // A JSON client must receive 422 with field detail; a redirect would be
        // followed by fetch and arrive as 200 HTML with no usable error.
        $this->actingInCompany($admin, $company)
            ->postJson('/inventory', ['name' => ''])
            ->assertStatus(422)
            ->assertJsonValidationErrors('name');
    }

    public function test_contact_validation_failure_also_answers_json(): void
    {
        $organization = $this->organization('INP5');
        $company = $this->company($organization, 'INP5CO');
        $admin = $this->admin($company);

        $this->actingInCompany($admin, $company)
            ->postJson('/contacts', ['type' => 'person', 'roles' => ['customer'], 'name' => ''])
            ->assertStatus(422)
            ->assertJsonValidationErrors('name');
    }

    public function test_creating_a_product_requires_the_create_permission(): void
    {
        $organization = $this->organization('INP6');
        $company = $this->company($organization, 'INP6CO');
        // Salesman has products.view but not products.create.
        $salesman = $this->user();
        $this->member($salesman, $company, CompanyRole::Salesman);

        $this->actingInCompany($salesman, $company)
            ->postJson('/inventory', [
                'name' => 'Unauthorized Widget',
                'base_unit_id' => 'piece',
            ])
            ->assertForbidden();

        $this->assertSame(0, Product::forCompany($company->id)->where('name', 'Unauthorized Widget')->count());
    }

    public function test_selling_unit_is_created_with_the_typed_price(): void
    {
        $organization = $this->organization('INP7');
        $company = $this->company($organization, 'INP7CO');
        $admin = $this->admin($company);

        $this->actingInCompany($admin, $company)
            ->postJson('/inventory', [
                'name' => 'Carried Price Widget',
                'base_unit_id' => 'piece',
                'selling_units' => [
                    ['name' => 'Piece', 'quantity' => 1, 'sale_price' => 99, 'is_default' => true],
                ],
            ])
            ->assertCreated();

        $product = Product::forCompany($company->id)->where('name', 'Carried Price Widget')->firstOrFail();
        $unit = SellingUnit::where('product_id', $product->id)->firstOrFail();
        $this->assertSame(99.0, (float) $unit->sale_price);
        $this->assertTrue((bool) $unit->is_default, 'the submitted default flag survives validation');
    }

    public function test_a_selling_unit_without_a_default_flag_still_gets_one(): void
    {
        $organization = $this->organization('INP8');
        $company = $this->company($organization, 'INP8CO');
        $admin = $this->admin($company);

        $this->actingInCompany($admin, $company)
            ->postJson('/inventory', [
                'name' => 'Defaultless Widget',
                'base_unit_id' => 'piece',
                'selling_units' => [
                    ['name' => 'Piece', 'quantity' => 1, 'sale_price' => 10],
                ],
            ])
            ->assertCreated();

        $product = Product::forCompany($company->id)->where('name', 'Defaultless Widget')->firstOrFail();
        $unit = SellingUnit::where('product_id', $product->id)->firstOrFail();
        $this->assertTrue((bool) $unit->is_default, 'the first unit becomes the default when none is marked');
    }
}
