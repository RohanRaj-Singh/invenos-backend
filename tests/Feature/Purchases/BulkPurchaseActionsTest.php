<?php

namespace Tests\Feature\Purchases;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use App\Models\Product;
use App\Models\PurchaseBill;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

class BulkPurchaseActionsTest extends CompanyTestCase
{
    private function productFor($company): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Bulk Purchase Product',
            'sku' => 'BPR-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'track_inventory' => true,
            'allow_negative_stock' => true,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 150,
            'is_default' => true,
        ]);

        DB::table('company_product_stock')->insert([
            'company_id' => $company->id,
            'product_id' => $product->id,
            'stock_quantity' => 0,
            'status' => 'out-of-stock',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $product;
    }

    private function supplier($company): Contact
    {
        return Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['supplier'],
            'name' => 'Bulk Supplier',
            'phone' => '03001234567',
        ]);
    }

    private function payload(Product $product, Contact $supplier, string $ref): array
    {
        return [
            'invoice_ref' => $ref,
            'items' => [[
                'product_id' => $product->id,
                'purchase_pack_name' => 'Piece',
                'purchase_pack_qty' => 1,
                'purchase_quantity' => 1,
                'unit_cost' => 100,
            ]],
            'supplier_id' => $supplier->id,
            'date' => now()->toDateString(),
            'amount_paid' => 100,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'status' => 'received',
        ];
    }

    private function seedBills($company, $user, Product $product, Contact $supplier, int $count): array
    {
        for ($i = 0; $i < $count; $i++) {
            $this->actingInCompany($user, $company)->post(
                '/purchases',
                $this->payload($product, $supplier, 'BPR-' . uniqid())
            );
        }

        return PurchaseBill::forCompany($company->id)->orderBy('id')->pluck('id')->all();
    }

    public function test_bulk_pdf_returns_a_pdf_for_selected_purchase_bills(): void
    {
        $organization = $this->organization('BPR');
        $company = $this->company($organization, 'BPRCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $product = $this->productFor($company);
        $supplier = $this->supplier($company);

        $ids = $this->seedBills($company, $admin, $product, $supplier, 2);
        $this->assertNotEmpty($ids, 'seed data must exist for this test to mean anything');

        $response = $this->actingInCompany($admin, $company)
            ->post('/purchases/bulk/pdf', ['ids' => $ids]);

        $response->assertOk();
        $this->assertStringContainsString('application/pdf', $response->headers->get('content-type'));
        $this->assertStringStartsWith('%PDF', $response->getContent());
    }

    public function test_bulk_pdf_rejects_more_than_fifty_documents(): void
    {
        $organization = $this->organization('BPR2');
        $company = $this->company($organization, 'BPR2CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/purchases/bulk/pdf', ['ids' => range(1, 51)])
            ->assertSessionHasErrors('ids');
    }

    /**
     * Purchase deletion is order-sensitive by design: an earlier bill is blocked
     * once a later bill has moved the same product's stock. A bulk request must
     * therefore delete what it can and report the rest, not fail wholesale.
     */
    public function test_bulk_delete_deletes_what_it_can_and_reports_the_rest(): void
    {
        $organization = $this->organization('BPR3');
        $company = $this->company($organization, 'BPR3CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $product = $this->productFor($company);
        $supplier = $this->supplier($company);

        $ids = $this->seedBills($company, $admin, $product, $supplier, 2);
        $this->assertCount(2, $ids);

        $this->actingInCompany($admin, $company)
            ->post('/purchases/bulk/delete', ['ids' => $ids, 'reason' => 'Test cleanup'])
            ->assertRedirect();

        $remaining = PurchaseBill::forCompany($company->id)->count();
        $trashed = PurchaseBill::forCompany($company->id)->onlyTrashed()->count();

        // At least one deletion must happen — a batch must never be a no-op.
        $this->assertGreaterThan(0, $trashed);
        $this->assertSame(2, $remaining + $trashed, 'every bill must be either active or trashed');
    }

    public function test_company_admin_without_platform_role_cannot_bulk_delete(): void
    {
        $organization = $this->organization('BPR4');
        $company = $this->company($organization, 'BPR4CO');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Admin);
        $product = $this->productFor($company);
        $supplier = $this->supplier($company);

        $ids = $this->seedBills($company, $salesman, $product, $supplier, 1);

        $this->actingInCompany($salesman, $company)
            ->post('/purchases/bulk/delete', ['ids' => $ids])
            ->assertForbidden();

        $this->assertSame(1, PurchaseBill::forCompany($company->id)->count());
    }
}
