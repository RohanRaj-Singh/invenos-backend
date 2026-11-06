<?php

namespace Tests\Feature\Foundation;

use App\Domains\Company\Services\OperationalOwnershipBackfill;
use App\Models\Company;
use App\Models\Contact;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\FinancialTransaction;
use App\Models\InventoryTransaction;
use App\Models\Organization;
use App\Models\Product;
use App\Models\PurchaseBill;
use App\Models\Sale;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OperationalOwnershipBackfillTest extends TestCase
{
    use RefreshDatabase;

    public function test_backfill_assigns_default_ownership_and_creates_company_stock(): void
    {
        $organization = Organization::query()->where('code', 'DEFAULT')->firstOrFail();
        $company = Company::query()->where('organization_id', $organization->id)->firstOrFail();

        $product = Product::create([
            'name' => 'Backfill Product',
            'sku' => 'BCK-001',
            'base_unit_id' => 'piece',
            'stock_quantity' => 12.5,
            'uncosted_qty' => 2,
            'average_cost' => 10.5,
            'status' => 'in-stock',
        ]);
        $sale = Sale::create([
            'invoice_number' => 'BCK-INV-001',
            'date' => now(),
            'created_by' => 'test',
        ]);
        $customer = Contact::create([
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Backfill Customer',
            'phone' => '03000000000',
        ]);
        $supplier = Contact::create([
            'type' => 'organization',
            'roles' => ['supplier'],
            'name' => 'Backfill Supplier',
            'phone' => '03000000001',
        ]);
        $purchase = PurchaseBill::create([
            'invoice_ref' => 'BCK-PUR-001',
            'supplier_id' => $supplier->id,
            'supplier_name' => $supplier->name,
            'date' => now(),
            'created_by' => 'test',
        ]);
        $category = ExpenseCategory::create(['name' => 'Backfill Category']);
        $expense = Expense::create([
            'expense_number' => 'BCK-EXP-001',
            'date' => now(),
            'category_id' => $category->id,
            'amount' => 50,
            'created_by' => 'test',
        ]);
        $financial = FinancialTransaction::create([
            'direction' => 'in',
            'type' => 'collection',
            'date' => now(),
            'amount' => 50,
            'method' => 'cash',
            'reference' => 'BCK-CASH-001',
            'created_by' => 'test',
        ]);
        $inventory = InventoryTransaction::create([
            'product_id' => $product->id,
            'type' => 'adjustment',
            'quantity' => 1,
            'unit' => 'piece',
            'date' => now(),
            'reference' => 'BCK-ADJ-001',
            'user' => 'test',
            'running_balance' => 1,
        ]);

        $counts = app(OperationalOwnershipBackfill::class)->run();

        $this->assertSame($organization->id, $product->fresh()->organization_id);
        $this->assertSame($company->id, $sale->fresh()->company_id);
        $this->assertSame($company->id, $customer->fresh()->company_id);
        $this->assertSame($company->id, $purchase->fresh()->company_id);
        $this->assertSame($organization->id, $category->fresh()->organization_id);
        $this->assertSame($company->id, $expense->fresh()->company_id);
        $this->assertSame($company->id, $financial->fresh()->company_id);
        $this->assertSame($company->id, $inventory->fresh()->company_id);
        $this->assertArrayHasKey('company_product_stock', $counts);

        $this->assertDatabaseHas('company_product_stock', [
            'company_id' => $company->id,
            'product_id' => $product->id,
            'stock_quantity' => 12.5,
            'uncosted_qty' => 2,
            'status' => 'in-stock',
        ]);
    }
}
