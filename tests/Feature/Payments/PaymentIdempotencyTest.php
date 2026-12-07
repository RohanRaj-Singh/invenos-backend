<?php

namespace Tests\Feature\Payments;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Payments\DTOs\RecordPaymentData;
use App\Domains\Payments\Services\PaymentService;
use App\Models\Contact;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

/**
 * A replayed payment reference must never settle the same invoice twice.
 * Before M3 the sale was mutated before the idempotent ledger write.
 */
class PaymentIdempotencyTest extends CompanyTestCase
{
    private function awaitingSale($company, $admin): Sale
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Idem Product',
            'sku' => 'IDM-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 100,
            'track_inventory' => true,
            'allow_negative_stock' => true,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();
        SellingUnit::create([
            'product_id' => $product->id, 'name' => 'Piece', 'unit_id' => 'piece',
            'quantity' => 1, 'sale_price' => 1000, 'is_default' => true,
        ]);
        DB::table('company_product_stock')->insert([
            'company_id' => $company->id, 'product_id' => $product->id,
            'stock_quantity' => 100, 'status' => 'in-stock',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        $customer = Contact::create([
            'company_id' => $company->id, 'type' => 'person',
            'roles' => ['customer'], 'name' => 'Idem Customer', 'phone' => '03002222222',
        ]);

        $this->actingInCompany($admin, $company)->post('/sales', [
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 8,
                'packaging_quantity' => 8,
                'packaging_name' => 'Piece',
                'unit_price' => 1000,
                'total' => 8000,
            ]],
            'customer_id' => $customer->id,
            'amount_paid' => 5000,
            'payment_method' => 'cash',
            'source' => 'pos',
        ]);

        return Sale::forCompany($company->id)->latest('id')->firstOrFail();
    }

    private function pay(Sale $sale, $admin, float $amount, string $reference): array
    {
        return app(PaymentService::class)->recordCustomerPayment(
            RecordPaymentData::fromRequest([
                'transaction_type' => 'sale',
                'transaction_id' => $sale->id,
                'amount' => $amount,
                'method' => 'cash',
                'reference' => $reference,
                'created_by' => $admin->username,
            ]),
        );
    }

    public function test_replaying_a_reference_does_not_settle_the_sale_twice(): void
    {
        $organization = $this->organization('IDM');
        $company = $this->company($organization, 'IDMCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $sale = $this->awaitingSale($company, $admin);
        $this->assertSame(3000.0, (float) $sale->outstanding_balance);

        $first = $this->pay($sale, $admin, 3000, 'DUP-REF-1');
        $this->assertFalse($first['duplicate'] ?? false);

        $sale->refresh();
        $this->assertSame(8000.0, (float) $sale->amount_paid);
        $this->assertSame(0.0, (float) $sale->outstanding_balance);

        // Replay the same reference. Must be a no-op, not a second settlement.
        $second = $this->pay($sale->fresh(), $admin, 3000, 'DUP-REF-1');
        $this->assertTrue($second['duplicate'] ?? false);

        $sale->refresh();
        $this->assertSame(8000.0, (float) $sale->amount_paid, 'amount_paid must not increment twice');

        $cashRows = DB::table('financial_transactions')
            ->where('linked_sale_id', $sale->id)
            ->where('type', 'collection')
            ->count();
        $this->assertSame(2, $cashRows, 'one initial receipt plus one later collection');
    }

    public function test_a_different_reference_still_settles(): void
    {
        $organization = $this->organization('IDM2');
        $company = $this->company($organization, 'IDM2CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $sale = $this->awaitingSale($company, $admin);

        $this->pay($sale, $admin, 1000, 'REF-A');
        $this->pay($sale->fresh(), $admin, 2000, 'REF-B');

        $sale->refresh();
        $this->assertSame(8000.0, (float) $sale->amount_paid);
        $this->assertSame(0.0, (float) $sale->outstanding_balance);
        $this->assertSame('paid', $sale->payment_status);
    }
}
