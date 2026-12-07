<?php

namespace Tests\Feature\Sales;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Money received beyond the bill has two legitimate outcomes:
 *
 * A. it is handed back as change, or
 * B. it is held on the customer's account as an advance.
 *
 * Both must leave the invoice settled by exactly the bill total. Neither may
 * inflate `amount_paid`, and an advance must reduce what the customer owes.
 */
class CustomerAdvanceTest extends CompanyTestCase
{
    private function productFor($company): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Advance Product',
            'sku' => 'ADV-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 1000,
            'track_inventory' => true,
            'allow_negative_stock' => true,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 1000,
            'is_default' => true,
        ]);

        DB::table('company_product_stock')->insert([
            'company_id' => $company->id,
            'product_id' => $product->id,
            'stock_quantity' => 1000,
            'status' => 'in-stock',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $product;
    }

    /** 8 units x 1000 = 8000 total. */
    private function payload(Product $product, array $extra = []): array
    {
        return array_merge([
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 8,
                'packaging_quantity' => 8,
                'packaging_name' => 'Piece',
                'unit_price' => 1000,
                'total' => 8000,
            ]],
            'payment_method' => 'cash',
            'source' => 'pos',
        ], $extra);
    }

    private function customer($company, string $name = 'Advance Customer'): Contact
    {
        return Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => $name,
            'phone' => '03001234567',
        ]);
    }

    private function setUpCompany(): array
    {
        $organization = $this->organization('ADV');
        $company = $this->company($organization, 'ADVCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $product = $this->productFor($company);

        return [$company, $admin, $product];
    }

    public function test_excess_is_held_as_an_advance_when_the_operator_asks_for_it(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();
        $customer = $this->customer($company);

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, [
                'customer_id' => $customer->id,
                'amount_tendered' => 10000,
                'amount_paid' => 10000,
                'excess_as_advance' => true,
            ]))
            ->assertSessionHasNoErrors();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();

        $this->assertSame(8000.0, (float) $sale->amount_paid, 'only the bill total settles the invoice');
        $this->assertSame(0.0, (float) $sale->change_amount, 'nothing is handed back');
        $this->assertSame(2000.0, (float) $sale->advance_amount, 'the excess is held on account');
        $this->assertSame(0.0, (float) $sale->outstanding_balance);
        $this->assertSame('paid', $sale->payment_status);
    }

    public function test_the_advance_is_recorded_as_cash_and_reduces_the_customer_balance(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();
        $customer = $this->customer($company);

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, [
                'customer_id' => $customer->id,
                'amount_tendered' => 10000,
                'amount_paid' => 10000,
                'excess_as_advance' => true,
            ]))
            ->assertSessionHasNoErrors();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();

        $advance = DB::table('financial_transactions')
            ->where('linked_sale_id', $sale->id)
            ->where('type', 'advance')
            ->first();

        $this->assertNotNull($advance, 'the advance must be a ledger row of its own');
        $this->assertSame(2000.0, (float) $advance->amount);
        $this->assertSame('in', $advance->direction);

        // The invoice raised 8000, the payment settled 8000 and the advance
        // settled a further 2000, so the customer is 2000 in credit.
        $customer->refresh();
        $this->assertSame(-2000.0, (float) $customer->current_balance);
    }

    public function test_without_the_flag_the_excess_is_change_as_before(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();
        $customer = $this->customer($company);

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, [
                'customer_id' => $customer->id,
                'amount_tendered' => 10000,
                'amount_paid' => 10000,
            ]))
            ->assertSessionHasNoErrors();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();

        $this->assertSame(8000.0, (float) $sale->amount_paid);
        $this->assertSame(2000.0, (float) $sale->change_amount);
        $this->assertSame(0.0, (float) $sale->advance_amount);

        $this->assertSame(
            0,
            DB::table('financial_transactions')
                ->where('linked_sale_id', $sale->id)
                ->where('type', 'advance')
                ->count(),
            'change must not be recorded as an advance',
        );

        // Change never touched the balance: the customer owes exactly the
        // settled invoice amount, nothing more.
        $customer->refresh();
        $this->assertSame(0.0, (float) $customer->current_balance);
    }

    public function test_an_advance_needs_a_customer_to_hold_it_against(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, [
                'amount_tendered' => 10000,
                'amount_paid' => 10000,
                'excess_as_advance' => true,
            ]))
            ->assertSessionHasErrors('customer_id');

        $this->assertSame(0, Sale::forCompany($company->id)->count());
    }

    public function test_an_advance_is_never_counted_as_a_payment_against_the_invoice(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();
        $customer = $this->customer($company);

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, [
                'customer_id' => $customer->id,
                'amount_tendered' => 10000,
                'amount_paid' => 10000,
                'excess_as_advance' => true,
            ]))
            ->assertSessionHasNoErrors();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();

        // The invoice is settled by the bill total alone. The advance is a
        // separate, traceable record.
        $this->assertSame(8000.0, (float) $sale->amount_paid);
        $this->assertSame(2000.0, (float) $sale->advance_amount);

        $collection = DB::table('financial_transactions')
            ->where('linked_sale_id', $sale->id)
            ->where('type', 'collection')
            ->first();

        $this->assertNotNull($collection);
        $this->assertSame(8000.0, (float) $collection->amount, 'the advance is not part of the receipt');
    }

    public function test_reversing_an_advance_leaves_the_invoice_settled(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();
        $customer = $this->customer($company);

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, [
                'customer_id' => $customer->id,
                'amount_tendered' => 10000,
                'amount_paid' => 10000,
                'excess_as_advance' => true,
            ]))
            ->assertSessionHasNoErrors();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();

        $advance = DB::table('financial_transactions')
            ->where('linked_sale_id', $sale->id)
            ->where('type', 'advance')
            ->first();

        $this->actingInCompany($admin, $company)
            ->delete('/payments/' . $advance->id)
            ->assertSessionHasNoErrors();

        $sale->refresh();

        // The invoice was settled by the bill total; reversing the advance
        // must not un-settle it.
        $this->assertSame(8000.0, (float) $sale->amount_paid);
        $this->assertSame(0.0, (float) $sale->outstanding_balance);
        $this->assertSame('paid', $sale->payment_status);

        // The money is no longer held, so the customer owes the invoice amount
        // and nothing more.
        $customer->refresh();
        $this->assertSame(0.0, (float) $customer->current_balance);
    }

    public function test_the_advance_counts_towards_cash_on_hand(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();
        $customer = $this->customer($company);

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, [
                'customer_id' => $customer->id,
                'amount_tendered' => 10000,
                'amount_paid' => 10000,
                'excess_as_advance' => true,
            ]))
            ->assertSessionHasNoErrors();

        // All 10 000 is real cash in the drawer: 8 000 settles the bill and
        // 2 000 is held on account.
        $balance = app(\App\Domains\Ledger\CashLedgerService::class)->balanceBefore('2999-01-01');
        $this->assertSame(10000.0, $balance);
    }
}
