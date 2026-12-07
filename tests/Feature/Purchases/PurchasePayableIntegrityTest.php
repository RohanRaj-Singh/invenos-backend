<?php

namespace Tests\Feature\Purchases;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use App\Models\Product;
use App\Models\PurchaseBill;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Purchase rules 4-6 plus the two defects M3 fixes: a bill-level discount was
 * silently dropped, and payment_method never reached the ledger row.
 */
class PurchasePayableIntegrityTest extends CompanyTestCase
{
    private function productFor($company): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Payable Product',
            'sku' => 'PAY-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'track_inventory' => true,
            'allow_negative_stock' => true,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        SellingUnit::create([
            'product_id' => $product->id, 'name' => 'Piece', 'unit_id' => 'piece',
            'quantity' => 1, 'sale_price' => 2000, 'is_default' => true,
        ]);
        DB::table('company_product_stock')->insert([
            'company_id' => $company->id, 'product_id' => $product->id,
            'stock_quantity' => 0, 'status' => 'out-of-stock',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        return $product;
    }

    private function supplier($company): Contact
    {
        return Contact::create([
            'company_id' => $company->id, 'type' => 'person',
            'roles' => ['supplier'], 'name' => 'Payable Supplier', 'phone' => '03003333333',
        ]);
    }

    /** 10 x 5000 = 50,000 to match the brief's worked example. */
    private function payload(Product $product, Contact $supplier, array $extra = []): array
    {
        return array_merge([
            'invoice_ref' => 'PUR-' . uniqid(),
            'supplier_id' => $supplier->id,
            'date' => now()->toDateString(),
            'items' => [[
                'product_id' => $product->id,
                'purchase_pack_name' => 'Piece',
                'purchase_pack_qty' => 1,
                'purchase_quantity' => 10,
                'unit_cost' => 5000,
            ]],
            'amount_paid' => 50000,
            'status' => 'received',
        ], $extra);
    }

    public function test_partial_payment_records_the_outstanding_payable(): void
    {
        $organization = $this->organization('PAY');
        $company = $this->company($organization, 'PAYCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/purchases', $this->payload($this->productFor($company), $this->supplier($company), [
                'amount_paid' => 30000,
            ]))
            ->assertSessionHasNoErrors();

        $bill = PurchaseBill::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame(50000.0, (float) $bill->total_amount);
        $this->assertSame(30000.0, (float) $bill->amount_paid);
        $this->assertSame(20000.0, (float) $bill->outstanding_balance);
        $this->assertSame('partial', $bill->payment_status);
    }

    public function test_fully_unpaid_purchase_keeps_the_full_payable(): void
    {
        $organization = $this->organization('PAY2');
        $company = $this->company($organization, 'PAY2CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/purchases', $this->payload($this->productFor($company), $this->supplier($company), [
                'amount_paid' => 0,
            ]))
            ->assertSessionHasNoErrors();

        $bill = PurchaseBill::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame(50000.0, (float) $bill->outstanding_balance);
        $this->assertSame('unpaid', $bill->payment_status);
    }

    public function test_supplier_is_required(): void
    {
        $organization = $this->organization('PAY3');
        $company = $this->company($organization, 'PAY3CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $payload = $this->payload($this->productFor($company), $this->supplier($company));
        unset($payload['supplier_id']);

        $this->actingInCompany($admin, $company)
            ->post('/purchases', $payload)
            ->assertSessionHasErrors('supplier_id');

        $this->assertSame(0, PurchaseBill::forCompany($company->id)->count());
    }

    public function test_bill_discount_now_reduces_the_persisted_total(): void
    {
        $organization = $this->organization('PAY4');
        $company = $this->company($organization, 'PAY4CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/purchases', $this->payload($this->productFor($company), $this->supplier($company), [
                'discount' => 5000,
                'amount_paid' => 45000,
            ]))
            ->assertSessionHasNoErrors();

        $bill = PurchaseBill::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame(5000.0, (float) $bill->discount, 'discount must be persisted');
        $this->assertSame(45000.0, (float) $bill->total_amount);
        $this->assertSame(0.0, (float) $bill->outstanding_balance);
    }

    public function test_payment_method_reaches_the_ledger_row(): void
    {
        $organization = $this->organization('PAY5');
        $company = $this->company($organization, 'PAY5CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/purchases', $this->payload($this->productFor($company), $this->supplier($company), [
                'payment_method' => 'card',
            ]))
            ->assertSessionHasNoErrors();

        $bill = PurchaseBill::forCompany($company->id)->latest('id')->firstOrFail();
        $row = DB::table('financial_transactions')
            ->where('linked_purchase_id', $bill->id)
            ->where('type', 'payout')
            ->first();

        $this->assertNotNull($row);
        $this->assertSame('card', $row->method, 'selected method must not be recorded as cash');
    }
}
