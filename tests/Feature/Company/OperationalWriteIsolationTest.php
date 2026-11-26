<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Category;
use App\Models\Contact;
use App\Models\ExpenseCategory;
use App\Models\FinancialTransaction;
use App\Models\Product;
use App\Models\PurchaseBill;
use App\Models\ReturnReason;
use App\Models\Sale;
use App\Models\SaleItem;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;

class OperationalWriteIsolationTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_cross_company_sale_customer_is_rejected(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $customerB = $this->contact($companyB->id, 'customer');
        $productA = $this->product($companyA, 'Product A');

        $this->actingInCompany($user, $companyA)
            ->post('/sales', [
                'invoice_number' => 'INV-CROSS-SALE',
                'customer_id' => $customerB->id,
                'date' => '2026-10-01',
                'items' => [[
                    'product_id' => $productA->id,
                    'quantity' => 1,
                    'packaging_quantity' => 1,
                    'unit_price' => 10,
                    'total' => 10,
                ]],
                'amount_paid' => 10,
                'payment_method' => 'cash',
                'payment_status' => 'paid',
            ])
            ->assertNotFound();

        $this->assertDatabaseMissing('sales', ['invoice_number' => 'INV-CROSS-SALE']);
    }

    public function test_cross_company_purchase_supplier_is_rejected(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $supplierB = $this->contact($companyB->id, 'supplier');
        $productA = $this->product($companyA, 'Product A');

        $this->actingInCompany($user, $companyA)
            ->post('/purchases', [
                'invoice_ref' => 'PUR-CROSS',
                'supplier_id' => $supplierB->id,
                'date' => '2026-10-01',
                'items' => [[
                    'product_id' => $productA->id,
                    'purchase_pack_qty' => 1,
                    'purchase_quantity' => 1,
                    'unit_cost' => 10,
                ]],
                'amount_paid' => 10,
                'payment_status' => 'paid',
                'status' => 'received',
            ])
            ->assertNotFound();

        $this->assertDatabaseMissing('purchase_bills', ['invoice_ref' => 'PUR-CROSS']);
    }

    public function test_cross_company_payment_is_rejected(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $saleB = $this->sale($companyB->id, 'INV-PAY-B', 100);

        $this->actingInCompany($user, $companyA)
            ->post('/payments/customer', [
                'transaction_type' => 'sale',
                'transaction_id' => $saleB->id,
                'amount' => 10,
                'method' => 'cash',
                'created_by' => 'test',
            ])
            ->assertNotFound();
    }

    public function test_cross_company_return_reference_is_rejected(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $saleB = $this->sale($companyB->id, 'INV-RET-B', 100);
        $productB = $this->product($companyB, 'Product B');
        $itemB = SaleItem::create([
            'sale_id' => $saleB->id,
            'product_id' => $productB->id,
            'product_name' => $productB->name,
            'packaging_name' => 'Piece',
            'packaging_quantity' => 1,
            'base_unit_quantity' => 1,
            'base_quantity' => 1,
            'unit_price' => 100,
            'total' => 100,
        ]);

        $this->actingInCompany($user, $companyA)
            ->post('/returns/sale', [
                'reference_id' => $saleB->id,
                'return_date' => '2026-10-02',
                'items' => [[
                    'reference_item_id' => $itemB->id,
                    'reference_item_type' => 'sale_item',
                    'product_id' => $productB->id,
                    'product_name' => $productB->name,
                    'quantity' => 1,
                    'base_quantity' => 1,
                    'unit_price' => 100,
                    'total' => 100,
                    'restock' => true,
                ]],
                'grand_total' => 100,
                'refund_amount' => 0,
            ])
            ->assertNotFound();

        $this->assertDatabaseMissing('returns', ['reference_id' => $saleB->id]);
    }

    public function test_cross_company_expense_category_and_inventory_product_are_rejected(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $categoryB = ExpenseCategory::create([
            'organization_id' => $companyB->organization_id,
            'name' => 'Category B',
        ]);
        $productB = $this->product($companyB, 'Product B');

        $this->actingInCompany($user, $companyA)
            ->post('/expenses', [
                'amount' => 10,
                'category_id' => $categoryB->id,
                'date' => '2026-10-01',
            ])
            ->assertNotFound();

        $this->actingInCompany($user, $companyA)
            ->post('/inventory/adjust', [
                'product_id' => $productB->id,
                'type' => 'adjustment',
                'quantity' => 1,
            ])
            ->assertNotFound();
    }

    public function test_cross_company_update_and_delete_paths_are_rejected(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();
        $this->organizationAdmin($user, $companyA->organization);

        $contactB = $this->contact($companyB->id, 'customer');
        $saleB = $this->sale($companyB->id, 'INV-MUTATE-B', 100);
        $productB = $this->product($companyB, 'Product B');

        $this->actingInCompany($user, $companyA)
            ->put("/contacts/{$contactB->id}", [
                'type' => 'person',
                'roles' => ['customer'],
                'name' => 'Changed',
                'phone' => '0300-CHANGED',
            ])
            ->assertNotFound();

        $this->actingInCompany($user, $companyA)
            ->delete("/sales/{$saleB->id}")
            ->assertNotFound();

        $this->actingInCompany($user, $companyA)
            ->put("/inventory/product/{$productB->id}", [
                'name' => 'Changed',
                'sku' => $productB->sku,
                'base_unit_id' => 'piece',
            ])
            ->assertNotFound();
    }

    public function test_operational_uniques_are_scoped(): void
    {
        [, $companyA, $companyB] = $this->twoCompanies();

        $this->sale($companyA->id, 'INV-DUP', 100);
        $this->sale($companyB->id, 'INV-DUP', 100);

        Product::create([
            'organization_id' => $companyA->organization_id,
            'name' => 'A',
            'sku' => 'DUP-SKU',
            'base_unit_id' => 'piece',
        ]);
        Product::create([
            'organization_id' => $companyB->organization_id,
            'name' => 'B',
            'sku' => 'DUP-SKU',
            'base_unit_id' => 'piece',
        ]);

        Category::create(['organization_id' => $companyA->organization_id, 'name' => 'DUP-CAT']);
        Category::create(['organization_id' => $companyB->organization_id, 'name' => 'DUP-CAT']);

        ReturnReason::create([
            'organization_id' => $companyA->organization_id,
            'type' => 'sale',
            'code' => 'DUP',
            'label' => 'A',
        ]);
        ReturnReason::create([
            'organization_id' => $companyB->organization_id,
            'type' => 'sale',
            'code' => 'DUP',
            'label' => 'B',
        ]);

        $this->financialTransaction($companyA->id, 'DUP-EVENT');
        $this->financialTransaction($companyB->id, 'DUP-EVENT');

        $this->assertDatabaseCount('sales', 2);
        $this->assertDatabaseCount('products', 2);
    }

    public function test_same_company_duplicate_invoice_is_still_rejected(): void
    {
        [, $companyA] = $this->twoCompanies();

        $this->sale($companyA->id, 'INV-SAME', 100);

        $this->expectException(QueryException::class);
        $this->sale($companyA->id, 'INV-SAME', 100);
    }

    private function twoCompanies(): array
    {
        $organizationA = $this->organization('ORGA');
        $organizationB = $this->organization('ORGB');
        $companyA = $this->company($organizationA, 'COA');
        $companyB = $this->company($organizationB, 'COB');

        $user = $this->user();
        $this->member($user, $companyA, CompanyRole::Admin);

        return [$user, $companyA, $companyB];
    }

    private function contact(int $companyId, string $role): Contact
    {
        return Contact::create([
            'company_id' => $companyId,
            'type' => $role === 'supplier' ? 'organization' : 'person',
            'roles' => [$role],
            'name' => ucfirst($role) . ' ' . $companyId,
            'phone' => '0300-' . $companyId,
        ]);
    }

    private function product($company, string $name): Product
    {
        return Product::create([
            'organization_id' => $company->organization_id,
            'name' => $name,
            'sku' => strtoupper(str_replace(' ', '-', $name)) . '-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 100,
            'track_inventory' => true,
        ]);
    }

    private function sale(int $companyId, string $invoice, int $amount): Sale
    {
        return Sale::create([
            'company_id' => $companyId,
            'invoice_number' => $invoice,
            'source' => 'pos',
            'date' => '2026-10-01',
            'customer_name' => 'Walk-in',
            'subtotal' => $amount,
            'discount' => 0,
            'grand_total' => $amount,
            'amount_paid' => $amount,
            'outstanding_balance' => 0,
            'payment_status' => 'paid',
            'created_by' => 'test',
        ]);
    }

    private function financialTransaction(int $companyId, string $eventKey): FinancialTransaction
    {
        return FinancialTransaction::create([
            'company_id' => $companyId,
            'direction' => 'in',
            'type' => 'collection',
            'date' => '2026-10-01',
            'amount' => 10,
            'method' => 'cash',
            'reference' => 'REF',
            'event_key' => $eventKey,
            'created_by' => 'test',
        ]);
    }
}
