<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\Product;
use App\Models\Sale;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

class OperationalReadIsolationTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_sales_lists_and_details_are_company_scoped(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $saleA = $this->sale($companyA->id, 'INV-A', 100);
        $saleB = $this->sale($companyB->id, 'INV-B', 999);

        $this->actingInCompany($user, $companyA)
            ->get('/sales')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('sales/SalesList')
                ->has('sales', 1)
                ->where('sales.0.invoice_number', 'INV-A'));

        $this->actingInCompany($user, $companyA)
            ->get("/sales/{$saleA->id}")
            ->assertOk();

        $this->actingInCompany($user, $companyA)
            ->get("/sales/{$saleB->id}")
            ->assertNotFound();
    }

    public function test_contacts_and_expenses_are_company_scoped(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $contactA = Contact::create([
            'company_id' => $companyA->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Customer A',
            'phone' => '0300-A',
        ]);
        $contactB = Contact::create([
            'company_id' => $companyB->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Customer B',
            'phone' => '0300-B',
        ]);

        $categoryA = ExpenseCategory::create([
            'organization_id' => $companyA->organization_id,
            'name' => 'Category A',
        ]);
        $categoryB = ExpenseCategory::create([
            'organization_id' => $companyB->organization_id,
            'name' => 'Category B',
        ]);

        $expenseA = $this->expense($companyA->id, $categoryA->id, 'EXP-A');
        $expenseB = $this->expense($companyB->id, $categoryB->id, 'EXP-B');

        $this->actingInCompany($user, $companyA)
            ->get('/contacts')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('contacts', 1)
                ->where('contacts.0.name', 'Customer A'));

        $this->actingInCompany($user, $companyA)
            ->get("/contacts/{$contactB->id}")
            ->assertNotFound();

        $this->actingInCompany($user, $companyA)
            ->get('/expenses')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('expenses', 1)
                ->where('expenses.0.expense_number', 'EXP-A'));

        $this->actingInCompany($user, $companyA)
            ->get("/expenses/{$expenseB->id}")
            ->assertNotFound();
    }

    public function test_inventory_and_catalog_reads_are_organization_scoped(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $productA = Product::create([
            'organization_id' => $companyA->organization_id,
            'name' => 'Product A',
            'sku' => 'SKU-A',
            'base_unit_id' => 'piece',
            'stock_quantity' => 10,
            'track_inventory' => true,
        ]);
        $this->adopt($companyA, $productA);

        Product::create([
            'organization_id' => $companyB->organization_id,
            'name' => 'Product B',
            'sku' => 'SKU-B',
            'base_unit_id' => 'piece',
            'stock_quantity' => 10,
            'track_inventory' => true,
        ]);

        $this->actingInCompany($user, $companyA)
            ->get('/inventory')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('products', 1)
                ->where('products.0.name', 'Product A'));
    }

    public function test_purchases_are_company_scoped(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $purchaseA = $this->purchase($companyA->id, 'PUR-A');
        $purchaseB = $this->purchase($companyB->id, 'PUR-B');

        $this->actingInCompany($user, $companyA)
            ->get('/purchases')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('purchases', 1)
                ->where('purchases.0.invoice_ref', 'PUR-A'));

        $this->actingInCompany($user, $companyA)
            ->get("/purchases/{$purchaseA->id}")
            ->assertOk();

        $this->actingInCompany($user, $companyA)
            ->get("/purchases/{$purchaseB->id}")
            ->assertNotFound();
    }

    public function test_clinic_reads_are_company_scoped(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $patientA = Contact::create([
            'company_id' => $companyA->id,
            'type' => 'person',
            'roles' => ['patient'],
            'name' => 'Patient A',
            'phone' => '0300-PA',
        ]);
        $patientB = Contact::create([
            'company_id' => $companyB->id,
            'type' => 'person',
            'roles' => ['patient'],
            'name' => 'Patient B',
            'phone' => '0300-PB',
        ]);

        $visitA = \App\Models\Consultation::create([
            'company_id' => $companyA->id,
            'patient_id' => $patientA->id,
            'visit_date' => '2026-10-01',
            'type' => 'General Consultation',
            'diagnosis' => 'A',
            'status' => 'completed',
            'created_by' => 'test',
        ]);
        $visitB = \App\Models\Consultation::create([
            'company_id' => $companyB->id,
            'patient_id' => $patientB->id,
            'visit_date' => '2026-10-01',
            'type' => 'General Consultation',
            'diagnosis' => 'B',
            'status' => 'completed',
            'created_by' => 'test',
        ]);

        $this->actingInCompany($user, $companyA)
            ->get('/clinic')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('patients', 1)
                ->where('patients.0.name', 'Patient A'));

        $this->actingInCompany($user, $companyA)
            ->get("/clinic/visit/{$visitA->id}")
            ->assertOk();

        $this->actingInCompany($user, $companyA)
            ->get("/clinic/visit/{$visitB->id}")
            ->assertNotFound();
    }

    public function test_sales_reports_are_company_scoped(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $this->sale($companyA->id, 'INV-A', 100);
        $this->sale($companyB->id, 'INV-B', 999);

        $this->actingInCompany($user, $companyA)
            ->get('/reports/sales?date_from=2026-01-01&date_to=2026-12-31')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('reports/SalesReport')
                ->has('report.sales', 1)
                ->where('report.sales.0.invoice_number', 'INV-A')
                ->where('report.summary.total_revenue', 100));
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

    private function purchase(int $companyId, string $invoice): \App\Models\PurchaseBill
    {
        $supplier = Contact::create([
            'company_id' => $companyId,
            'type' => 'organization',
            'roles' => ['supplier'],
            'name' => "Supplier {$invoice}",
            'phone' => "0300-{$invoice}",
        ]);

        return \App\Models\PurchaseBill::create([
            'company_id' => $companyId,
            'invoice_ref' => $invoice,
            'supplier_id' => $supplier->id,
            'supplier_name' => $supplier->name,
            'date' => '2026-10-01',
            'subtotal' => 100,
            'discount' => 0,
            'total_amount' => 100,
            'amount_paid' => 100,
            'outstanding_balance' => 0,
            'payment_status' => 'paid',
            'status' => 'received',
            'created_by' => 'test',
        ]);
    }

    private function expense(int $companyId, int $categoryId, string $number): Expense
    {
        return Expense::create([
            'company_id' => $companyId,
            'expense_number' => $number,
            'date' => '2026-10-01',
            'category_id' => $categoryId,
            'amount' => 50,
            'paid_to' => 'Vendor',
            'payment_method' => 'cash',
            'created_by' => 'test',
        ]);
    }
}
