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
 * A double tap on a slow tablet used to create two bills: `saving` was never
 * read, there was no idempotency key, and the client-generated invoice_ref was
 * regenerated per tap so the unique rule never caught it.
 */
class PurchaseIdempotencyTest extends CompanyTestCase
{
    private function productFor($company): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Idempotent Product',
            'sku' => 'IDEM-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'track_inventory' => true,
            'allow_negative_stock' => true,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        SellingUnit::create([
            'product_id' => $product->id, 'name' => 'Piece', 'unit_id' => 'piece',
            'quantity' => 1, 'sale_price' => 100, 'is_default' => true,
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
            'roles' => ['supplier'], 'name' => 'Idempotent Supplier', 'phone' => '03004444444',
        ]);
    }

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
                'unit_cost' => 100,
            ]],
            'amount_paid' => 1000,
            'status' => 'received',
        ], $extra);
    }

    private function stockOf($company, Product $product): float
    {
        return (float) DB::table('company_product_stock')
            ->where('company_id', $company->id)
            ->where('product_id', $product->id)
            ->value('stock_quantity');
    }

    public function test_replaying_the_same_key_creates_one_bill_and_one_stock_movement(): void
    {
        $organization = $this->organization('IDEM');
        $company = $this->company($organization, 'IDEMCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $product = $this->productFor($company);
        $payload = $this->payload($product, $this->supplier($company), [
            'checkout_idempotency_key' => 'tap-12345678',
        ]);

        $this->actingInCompany($admin, $company)->post('/purchases', $payload)->assertSessionHasNoErrors();
        $this->actingInCompany($admin, $company)->post('/purchases', $payload)->assertSessionHasNoErrors();

        $this->assertSame(1, PurchaseBill::forCompany($company->id)->count(), 'a retried tap must not create a second bill');
        $this->assertSame(10.0, $this->stockOf($company, $product), 'stock must not be received twice');
    }

    public function test_a_reused_key_with_different_contents_is_rejected(): void
    {
        $organization = $this->organization('IDEM2');
        $company = $this->company($organization, 'IDEM2CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $product = $this->productFor($company);
        $supplier = $this->supplier($company);
        $key = 'tap-conflict-1';

        $this->actingInCompany($admin, $company)
            ->post('/purchases', $this->payload($product, $supplier, ['checkout_idempotency_key' => $key]))
            ->assertSessionHasNoErrors();

        $this->actingInCompany($admin, $company)
            ->post('/purchases', $this->payload($product, $supplier, [
                'checkout_idempotency_key' => $key,
                'amount_paid' => 400,
            ]))
            ->assertSessionHasErrors('checkout');

        $this->assertSame(1, PurchaseBill::forCompany($company->id)->count());
    }

    public function test_without_a_key_each_submission_is_a_distinct_bill(): void
    {
        $organization = $this->organization('IDEM3');
        $company = $this->company($organization, 'IDEM3CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $product = $this->productFor($company);
        $supplier = $this->supplier($company);

        // Two deliberate, separate purchases must still both be recorded.
        $this->actingInCompany($admin, $company)
            ->post('/purchases', $this->payload($product, $supplier))
            ->assertSessionHasNoErrors();
        $this->actingInCompany($admin, $company)
            ->post('/purchases', $this->payload($product, $supplier))
            ->assertSessionHasNoErrors();

        $this->assertSame(2, PurchaseBill::forCompany($company->id)->count());
    }

    public function test_the_server_generates_the_invoice_reference_when_omitted(): void
    {
        $organization = $this->organization('IDEM4');
        $company = $this->company($organization, 'IDEM4CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $payload = $this->payload($this->productFor($company), $this->supplier($company));
        unset($payload['invoice_ref']);

        $this->actingInCompany($admin, $company)->post('/purchases', $payload)->assertSessionHasNoErrors();

        $bill = PurchaseBill::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertNotEmpty($bill->invoice_ref);
        $this->assertStringStartsWith('PUR-', $bill->invoice_ref);
    }

    public function test_explicit_tender_records_change_without_inflating_the_payable(): void
    {
        $organization = $this->organization('IDEM5');
        $company = $this->company($organization, 'IDEM5CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        // 10 x 100 = 1,000 bill; hand over 1,200.
        $this->actingInCompany($admin, $company)
            ->post('/purchases', $this->payload($this->productFor($company), $this->supplier($company), [
                'amount_tendered' => 1200,
                'amount_paid' => 1200,
            ]))
            ->assertSessionHasNoErrors();

        $bill = PurchaseBill::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame(1000.0, (float) $bill->amount_paid, 'only the bill total settles');
        $this->assertSame(1200.0, (float) $bill->amount_tendered);
        $this->assertSame(200.0, (float) $bill->change_amount);
        $this->assertSame(0.0, (float) $bill->outstanding_balance);
        $this->assertSame('paid', $bill->payment_status);

        $cash = DB::table('financial_transactions')
            ->where('linked_purchase_id', $bill->id)
            ->where('type', 'payout')
            ->value('amount');
        $this->assertSame(1000.0, (float) $cash, 'change must never be recorded as a payment');
    }

    public function test_an_omitted_amount_is_a_zero_payable_only_when_the_client_sends_zero(): void
    {
        $organization = $this->organization('IDEM6');
        $company = $this->company($organization, 'IDEM6CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        // The UI never sends a blank amount: it resolves blank to the bill total
        // before posting. A client that genuinely sends nothing means zero paid.
        $payload = $this->payload($this->productFor($company), $this->supplier($company));
        unset($payload['amount_paid']);

        $this->actingInCompany($admin, $company)->post('/purchases', $payload)->assertSessionHasNoErrors();

        $bill = PurchaseBill::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame(0.0, (float) $bill->amount_paid);
        $this->assertSame(1000.0, (float) $bill->outstanding_balance);
        $this->assertSame('unpaid', $bill->payment_status);
    }
}
