<?php

namespace Tests\Feature\Foundation;

use App\Models\Company;
use App\Models\CompanyProductStock;
use App\Models\Organization;
use App\Models\Product;
use App\Models\Sale;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class OperationalOwnershipSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_operational_ownership_columns_and_stock_table_exist(): void
    {
        foreach (['products', 'product_categories', 'expense_categories', 'return_reasons'] as $table) {
            $this->assertTrue(Schema::hasColumn($table, 'organization_id'), "{$table} missing organization_id");
        }

        foreach ([
            'contacts',
            'sales',
            'purchase_bills',
            'expenses',
            'returns',
            'financial_transactions',
            'inventory_transactions',
            'consultations',
            'prescriptions',
        ] as $table) {
            $this->assertTrue(Schema::hasColumn($table, 'company_id'), "{$table} missing company_id");
        }

        $this->assertTrue(Schema::hasTable('company_product_stock'));
        foreach ([
            'company_id',
            'product_id',
            'stock_quantity',
            'uncosted_qty',
            'average_cost',
            'last_purchase_cost',
            'status',
        ] as $column) {
            $this->assertTrue(Schema::hasColumn('company_product_stock', $column), "company_product_stock missing {$column}");
        }
    }

    public function test_ownership_relationships_are_available(): void
    {
        $organization = Organization::query()->where('code', 'DEFAULT')->firstOrFail();
        $company = Company::query()->where('organization_id', $organization->id)->firstOrFail();

        $product = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Ownership Product',
            'sku' => 'OWN-001',
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
        ]);

        $sale = Sale::create([
            'company_id' => $company->id,
            'invoice_number' => 'OWN-INV-001',
            'date' => now(),
            'created_by' => 'test',
        ]);

        $stock = CompanyProductStock::forCompany($company->id)->updateOrCreate(
            ['product_id' => $product->id],
            ['stock_quantity' => 4, 'status' => 'in-stock'],
        );

        $this->assertSame($organization->id, $product->organization->id);
        $this->assertSame($company->id, $sale->company->id);
        $this->assertSame($company->id, $stock->company->id);
        $this->assertSame($product->id, $stock->product->id);
    }
}
