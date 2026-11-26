<?php

namespace Tests\Feature\Foundation;

use App\Models\Product;
use App\Models\ProductTemplate;
use App\Models\ProductTemplatePackaging;
use App\Models\ProductTemplateSellingUnit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/**
 * Phase 1 is additive only: the new ownership columns and template tables must
 * exist while the current adoption model keeps working untouched.
 */
class ProductTemplateSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_template_tables_and_ownership_columns_exist(): void
    {
        foreach ([
            'product_templates',
            'product_template_selling_units',
            'product_template_packaging',
        ] as $table) {
            $this->assertTrue(Schema::hasTable($table), "Missing table: {$table}");
        }

        $this->assertTrue(Schema::hasColumn('products', 'company_id'));
        $this->assertTrue(Schema::hasColumn('products', 'template_id'));
        $this->assertTrue(Schema::hasColumn('product_categories', 'company_id'));

        // Nothing was removed in this phase.
        $this->assertTrue(Schema::hasColumn('products', 'organization_id'));
        $this->assertTrue(Schema::hasTable('company_products'));
        $this->assertTrue(Schema::hasTable('company_selling_unit_prices'));
    }

    public function test_company_id_is_not_mass_assignable_on_products(): void
    {
        $this->assertNotContains('company_id', (new Product())->getFillable());
        $this->assertNotContains('template_id', (new Product())->getFillable());
    }

    public function test_template_owns_child_configuration(): void
    {
        $organization = \App\Models\Organization::create([
            'name' => 'Template Org',
            'code' => 'TPLORG',
        ]);

        $template = ProductTemplate::create([
            'organization_id' => $organization->id,
            'name' => 'Premium Cotton Suit',
            'sku' => 'TPL-1',
            'base_unit_id' => 'piece',
        ]);

        ProductTemplateSellingUnit::create([
            'template_id' => $template->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 2500,
            'is_default' => true,
        ]);

        $this->assertCount(1, $template->fresh()->sellingUnits);
        $this->assertEquals(2500.0, $template->fresh()->sellingUnits->first()->sale_price);
        $this->assertTrue($template->fresh()->is_active);
        $this->assertFalse($template->fresh()->isRetired());
    }

    public function test_template_has_no_stock_or_cost_concept(): void
    {
        // A template must never carry operational fields.
        $columns = Schema::getColumnListing('product_templates');

        foreach (['stock_quantity', 'average_cost', 'last_purchase_cost', 'status', 'uncosted_qty'] as $forbidden) {
            $this->assertNotContains($forbidden, $columns, "Template must not carry {$forbidden}");
        }
    }
}
