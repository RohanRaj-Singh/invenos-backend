<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\AuditLog;
use App\Models\Contact;
use App\Models\FinancialTransaction;
use App\Models\Product;
use App\Models\PurchaseBill;
use App\Models\PurchaseBillItem;
use App\Models\ReturnModel;
use App\Models\Sale;
use App\Models\SaleItem;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

class RecordAccessIsolationTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_product_detail_only_shows_its_own_company_transactions(): void
    {
        $organization = $this->organization('SHARED');
        $companyA = $this->company($organization, 'COA');
        $companyB = $this->company($organization, 'COB');
        $user = $this->user();
        $this->member($user, $companyA, CompanyRole::Admin);

        $productA = $this->makeProduct($companyA, 'SHARED-A');
        $productB = $this->makeProduct($companyB, 'SHARED-B');

        $saleA = $this->sale($companyA->id, 'INV-PRODUCT-A', 100);
        SaleItem::create([
            'sale_id' => $saleA->id,
            'product_id' => $productA->id,
            'product_name' => $productA->name,
            'packaging_name' => 'Piece',
            'packaging_quantity' => 1,
            'base_unit_quantity' => 1,
            'base_quantity' => 1,
            'unit_price' => 100,
            'total' => 100,
        ]);

        $supplierA = $this->contact($companyA->id, 'supplier');
        $purchaseA = $this->purchase($companyA->id, $supplierA->id, 'PUR-PRODUCT-A');
        PurchaseBillItem::create([
            'purchase_bill_id' => $purchaseA->id,
            'product_id' => $productA->id,
            'product_name' => $productA->name,
            'base_unit_id' => 'piece',
            'base_unit_name' => 'Piece',
            'purchase_pack_name' => 'Piece',
            'purchase_pack_qty' => 1,
            'purchase_quantity' => 1,
            'unit_cost' => 100,
            'total_cost' => 100,
        ]);

        // Company B's history lives on company B's own product.
        $saleB = $this->sale($companyB->id, 'INV-PRODUCT-B', 100);
        SaleItem::create([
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
            ->get("/inventory/product/{$productA->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('sales', 1)
                ->has('purchases', 1));

        // Company B's product is not reachable from company A.
        $this->actingInCompany($user, $companyA)
            ->get("/inventory/product/{$productB->id}")
            ->assertNotFound();
    }

    private function makeProduct($company, string $sku): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => "Product {$sku}",
            'sku' => $sku,
            'base_unit_id' => 'piece',
            'stock_quantity' => 10,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        return $product;
    }

    public function test_cross_company_print_pdf_and_return_detail_are_rejected(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $saleB = $this->sale($companyB->id, 'INV-DOC-B', 100);
        $supplierB = $this->contact($companyB->id, 'supplier');
        $purchaseB = $this->purchase($companyB->id, $supplierB->id, 'PUR-DOC-B');
        $paymentB = $this->payment($companyB->id);
        $returnB = $this->return($companyB->id, $saleB->id);

        $this->actingInCompany($user, $companyA)
            ->get("/sales/{$saleB->id}/print")
            ->assertNotFound();

        $this->actingInCompany($user, $companyA)
            ->get("/sales/{$saleB->id}/pdf")
            ->assertNotFound();

        $this->actingInCompany($user, $companyA)
            ->get("/purchases/{$purchaseB->id}/print")
            ->assertNotFound();

        $this->actingInCompany($user, $companyA)
            ->get("/payments/print/receipt/{$paymentB->id}")
            ->assertNotFound();

        $this->actingInCompany($user, $companyA)
            ->get("/returns/{$returnB->id}")
            ->assertNotFound();
    }

    public function test_report_share_download_is_company_bound(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $fileA = 'invenos-share-' . $companyA->id . '-test-a.pdf';
        $fileB = 'invenos-share-' . $companyB->id . '-test-b.pdf';
        $disk = Storage::disk('local');
        $disk->put("report-shares/{$companyA->id}/{$fileA}", 'pdf');
        $disk->put("report-shares/{$companyB->id}/{$fileB}", 'pdf');

        try {
            $this->actingInCompany($user, $companyA)
                ->get("/reports/share/download/{$fileB}")
                ->assertNotFound();

            $this->actingInCompany($user, $companyA)
                ->get("/reports/share/download/{$fileA}")
                ->assertOk();
        } finally {
            $disk->delete([
                "report-shares/{$companyA->id}/{$fileA}",
                "report-shares/{$companyB->id}/{$fileB}",
            ]);
        }
    }

    public function test_recycle_bin_only_lists_active_company_records(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        $saleB = $this->sale($companyB->id, 'INV-BIN-B', 100);
        $saleB->delete();

        $this->actingInCompany($user, $companyA)
            ->get('/utilities/recycle-bin?type=sales')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('items', 0));

        $this->actingInCompany($user, $companyA)
            ->post("/utilities/recycle-bin/sale/{$saleB->id}/restore")
            ->assertRedirect()
            ->assertSessionHas('error');
    }

    public function test_audit_log_utility_is_organization_scoped(): void
    {
        [$user, $companyA, $companyB] = $this->twoCompanies();

        AuditLog::create([
            'organization_id' => $companyA->organization_id,
            'event' => 'test.a',
            'auditable_type' => Sale::class,
            'auditable_id' => 0,
            'description' => 'Organization A',
        ]);
        AuditLog::create([
            'organization_id' => $companyB->organization_id,
            'event' => 'test.b',
            'auditable_type' => Sale::class,
            'auditable_id' => 0,
            'description' => 'Organization B',
        ]);

        $this->actingInCompany($user, $companyA)
            ->get('/utilities/audit-log')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('logs', 1)
                ->where('logs.0.description', 'Organization A'));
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

    private function purchase(int $companyId, int $supplierId, string $invoice): PurchaseBill
    {
        return PurchaseBill::create([
            'company_id' => $companyId,
            'invoice_ref' => $invoice,
            'supplier_id' => $supplierId,
            'supplier_name' => 'Supplier',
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

    private function payment(int $companyId): FinancialTransaction
    {
        return FinancialTransaction::create([
            'company_id' => $companyId,
            'direction' => 'in',
            'type' => 'collection',
            'date' => '2026-10-01',
            'amount' => 10,
            'method' => 'cash',
            'reference' => 'PAY-B',
            'event_key' => 'pay-b',
            'created_by' => 'test',
        ]);
    }

    private function return(int $companyId, int $saleId): ReturnModel
    {
        return ReturnModel::create([
            'company_id' => $companyId,
            'return_number' => 'SR-B-1',
            'type' => 'SALE',
            'reference_type' => 'sale',
            'reference_id' => $saleId,
            'return_date' => '2026-10-02',
            'status' => 'pending',
            'subtotal' => 10,
            'discount' => 0,
            'grand_total' => 10,
            'refund_amount' => 0,
            'created_by' => 'test',
        ]);
    }
}
