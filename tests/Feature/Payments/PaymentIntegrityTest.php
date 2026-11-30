<?php

namespace Tests\Feature\Payments;

use App\Domains\Payments\DTOs\RecordPaymentData;
use App\Domains\Payments\Services\PaymentService;
use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use App\Models\FinancialTransaction;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Company\CompanyTestCase;

class PaymentIntegrityTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_manual_payment_reversal_cannot_be_applied_twice(): void
    {
        [$company, $user, $sale] = $this->saleScenario(5000, 2000);

        $payment = FinancialTransaction::where('linked_sale_id', $sale->id)
            ->where('type', 'collection')
            ->firstOrFail();

        $this->actingInCompany($user, $company)
            ->delete("/payments/{$payment->id}")
            ->assertRedirect();

        $sale->refresh();
        $this->assertSame(0.0, (float) $sale->amount_paid);
        $this->assertSame(5000.0, (float) $sale->outstanding_balance);
        $this->assertSame('unpaid', $sale->payment_status);

        $this->actingInCompany($user, $company)
            ->delete("/payments/{$payment->id}")
            ->assertStatus(422);

        $sale->refresh();
        $this->assertSame(0.0, (float) $sale->amount_paid);
    }

    public function test_sale_payment_cannot_exceed_the_remaining_balance(): void
    {
        [, , $sale] = $this->saleScenario(5000, 3000);

        $this->expectException(\RuntimeException::class);

        app(PaymentService::class)->recordCustomerPayment(
            new RecordPaymentData('sale', $sale->id, 9000, 'cash', null, 'Test')
        );
    }

    public function test_checkout_replay_does_not_record_payment_twice(): void
    {
        [$company, $user, $sale] = $this->saleScenario(5000, 5000);

        $this->assertSame(1, FinancialTransaction::where('linked_sale_id', $sale->id)
            ->where('type', 'collection')
            ->count());
        $this->assertSame(5000.0, (float) $sale->amount_paid);
    }

    public function test_checkout_records_tendered_change_and_applied_amounts(): void
    {
        [$company, $user, $sale] = $this->saleScenario(5000, 6000);

        $this->assertSame(5000.0, (float) $sale->amount_paid);
        $this->assertSame(6000.0, (float) $sale->amount_tendered);
        $this->assertSame(1000.0, (float) $sale->change_amount);
        $this->assertSame(0.0, (float) $sale->outstanding_balance);
        $this->assertSame('paid', $sale->payment_status);

        $this->assertDatabaseHas('financial_transactions', [
            'linked_sale_id' => $sale->id,
            'type' => 'collection',
            'amount' => 5000,
        ]);
    }

    public function test_checkout_rejects_a_discount_larger_than_the_subtotal(): void
    {
        $organization = $this->organization('PAY-DISC');
        $company = $this->company($organization, 'PAY-DISC-A');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);

        $product = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Discount Product',
            'sku' => 'DISC-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 10,
            'track_inventory' => true,
        ]);
        $unit = SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);

        $this->adopt($company, $product);

        $this->actingInCompany($user, $company)->post('/sales', [
            'customer_id' => null,
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 1,
                'packaging_quantity' => 1,
                'unit_price' => 100,
                'total' => 100,
                'selling_unit_id' => $unit->id,
            ]],
            'discount' => 500,
            'amount_paid' => 0,
            'payment_method' => 'cash',
            'payment_status' => 'unpaid',
            'source' => 'pos',
        ])->assertSessionHasErrors('discount');

        $this->assertSame(0, Sale::forCompany($company->id)->count());
    }

    /**
     * @return array{0: \App\Models\Company, 1: \App\Models\User, 2: Sale}
     */
    private function saleScenario(float $total, float $paid): array
    {
        $organization = $this->organization('PAY');
        $company = $this->company($organization, 'PAY-A');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);

        $customer = Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Customer',
            'phone' => '0300-1',
        ]);

        $product = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Paid Product',
            'sku' => 'PAY-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 10,
            'track_inventory' => true,
        ]);
        $unit = SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => $total,
            'is_default' => true,
        ]);

        $this->adopt($company, $product);
        \App\Models\CompanyProductStock::query()->updateOrCreate(
            ['company_id' => $company->id, 'product_id' => $product->id],
            ['stock_quantity' => 10, 'uncosted_qty' => 0, 'status' => 'in-stock'],
        );

        $this->actingInCompany($user, $company)->post('/sales', [
            'checkout_idempotency_key' => (string) \Illuminate\Support\Str::uuid(),
            'customer_id' => $customer->id,
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 1,
                'packaging_quantity' => 1,
                'unit_price' => $total,
                'total' => $total,
                'selling_unit_id' => $unit->id,
            ]],
            'amount_paid' => $paid,
            'payment_method' => 'cash',
            'payment_status' => $paid >= $total ? 'paid' : 'partial',
            'source' => 'pos',
        ])->assertRedirect();

        $sale = Sale::forCompany($company->id)->firstOrFail();

        return [$company, $user, $sale];
    }
}
