<?php

namespace Tests\Feature\Sales;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Non-negotiable business rules 1-3 and 9:
 * a sale may omit the customer only when it is fully settled, credit needs
 * permission, and payments never rewrite the original total.
 */
class CreditSaleIntegrityTest extends CompanyTestCase
{
    private function productFor($company): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Credit Product',
            'sku' => 'CRD-' . uniqid(),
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

    /** 8 units x 1000 = 8000 total, matching the brief's worked examples. */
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
            'amount_paid' => 8000,
            'payment_method' => 'cash',
            'source' => 'pos',
        ], $extra);
    }

    private function customer($company, string $name = 'Credit Customer'): Contact
    {
        return Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => $name,
            'phone' => '03001234567',
        ]);
    }

    /** Give a membership the credit permission explicitly. */
    private function grantCredit($user, $company): void
    {
        DB::table('company_user')
            ->where('user_id', $user->id)
            ->where('company_id', $company->id)
            ->update(['permission_overrides' => json_encode(['sales.credit' => true])]);
    }

    private function setUpCompany(): array
    {
        $organization = $this->organization('CRD');
        $company = $this->company($organization, 'CRDCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $product = $this->productFor($company);

        return [$company, $admin, $product];
    }

    // ─── Rule 1: walk-in only when settled ───────────────────────────────

    /**
     * The UI resolves a blank amount field to the bill total before posting, so
     * a blank field is a normal paid sale rather than a silent credit sale.
     */
    public function test_an_omitted_amount_is_a_zero_balance_sale_for_the_server(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();

        $payload = $this->payload($product, [
            'customer_id' => $this->customer($company)->id,
        ]);
        unset($payload['amount_paid']);

        // The server cannot read a missing amount as paid; it records what it was
        // given. This is why the UI must resolve blank to the total itself.
        $this->actingInCompany($admin, $company)
            ->post('/sales', $payload)
            ->assertSessionHasNoErrors();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame(0.0, (float) $sale->amount_paid);
        $this->assertSame(8000.0, (float) $sale->outstanding_balance);
        $this->assertSame('unpaid', $sale->payment_status);
    }

    public function test_explicit_tender_records_change_and_never_inflates_amount_paid(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, [
                'amount_tendered' => 10000,
                'amount_paid' => 10000,
            ]))
            ->assertSessionHasNoErrors();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame(8000.0, (float) $sale->amount_paid, 'only the bill total settles');
        $this->assertSame(10000.0, (float) $sale->amount_tendered);
        $this->assertSame(2000.0, (float) $sale->change_amount);
        $this->assertSame(0.0, (float) $sale->outstanding_balance);
        $this->assertSame('paid', $sale->payment_status);
    }

    public function test_fully_paid_walk_in_sale_is_allowed(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product))
            ->assertSessionHasNoErrors();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertNull($sale->customer_id);
        $this->assertSame('paid', $sale->payment_status);
        $this->assertSame(0.0, (float) $sale->outstanding_balance);
    }

    public function test_partially_paid_walk_in_sale_is_rejected(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, ['amount_paid' => 5000]))
            ->assertSessionHasErrors('customer_id');

        $this->assertSame(0, Sale::forCompany($company->id)->count());
    }

    public function test_fully_unpaid_walk_in_sale_is_rejected(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, ['amount_paid' => 0]))
            ->assertSessionHasErrors('customer_id');

        $this->assertSame(0, Sale::forCompany($company->id)->count());
    }

    // ─── Rule 2: partial payment with a customer ─────────────────────────

    public function test_partial_payment_with_customer_records_the_balance(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();
        $customer = $this->customer($company);

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, [
                'customer_id' => $customer->id,
                'amount_paid' => 5000,
            ]))
            ->assertSessionHasNoErrors();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame(8000.0, (float) $sale->grand_total);
        $this->assertSame(5000.0, (float) $sale->amount_paid);
        $this->assertSame(3000.0, (float) $sale->outstanding_balance);
        $this->assertSame(0.0, (float) $sale->change_amount);
        $this->assertSame('partial', $sale->payment_status);
    }

    // ─── Rule 3: full credit needs the permission ────────────────────────

    public function test_full_credit_with_customer_and_permission_is_allowed(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();
        $customer = $this->customer($company);

        $this->assertTrue(
            app(AuthorizationService::class)->companyAllows($admin, $company, 'sales.credit'),
            'Admin should receive sales.credit through the full catalog',
        );

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, [
                'customer_id' => $customer->id,
                'amount_paid' => 0,
            ]))
            ->assertSessionHasNoErrors();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame(8000.0, (float) $sale->outstanding_balance);
        $this->assertSame(0.0, (float) $sale->amount_paid);
        $this->assertSame('unpaid', $sale->payment_status);
    }

    public function test_credit_permission_is_not_granted_to_salesmen(): void
    {
        $organization = $this->organization('CRD2');
        $company = $this->company($organization, 'CRD2CO');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);

        $this->assertFalse(
            app(AuthorizationService::class)->companyAllows($salesman, $company, 'sales.credit'),
            'A salesman must not be able to record unlimited credit by default',
        );
    }

    public function test_salesman_cannot_record_full_credit(): void
    {
        $organization = $this->organization('CRD3');
        $company = $this->company($organization, 'CRD3CO');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);
        $product = $this->productFor($company);
        $customer = $this->customer($company);

        $this->actingInCompany($salesman, $company)
            ->post('/sales', $this->payload($product, [
                'customer_id' => $customer->id,
                'amount_paid' => 0,
            ]))
            ->assertSessionHasErrors('amount_paid');

        $this->assertSame(0, Sale::forCompany($company->id)->count());
    }

    public function test_salesman_may_still_take_a_partial_payment(): void
    {
        $organization = $this->organization('CRD4');
        $company = $this->company($organization, 'CRD4CO');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);
        $product = $this->productFor($company);
        $customer = $this->customer($company);

        $this->actingInCompany($salesman, $company)
            ->post('/sales', $this->payload($product, [
                'customer_id' => $customer->id,
                'amount_paid' => 5000,
            ]))
            ->assertSessionHasNoErrors();

        $this->assertSame(1, Sale::forCompany($company->id)->count());
    }

    // ─── Overpayment / change ────────────────────────────────────────────

    public function test_overpayment_records_change_and_does_not_inflate_paid(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();

        $this->actingInCompany($admin, $company)
            ->post('/sales', $this->payload($product, ['amount_paid' => 10000]))
            ->assertSessionHasNoErrors();

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame(8000.0, (float) $sale->grand_total);
        $this->assertSame(8000.0, (float) $sale->amount_paid, 'applied must be clamped to the total');
        $this->assertSame(2000.0, (float) $sale->change_amount);
        $this->assertSame(10000.0, (float) $sale->amount_tendered);
        $this->assertSame(0.0, (float) $sale->outstanding_balance);

        // Change is not revenue and must not reach the cash ledger as a receipt.
        $row = DB::table('financial_transactions')
            ->where('linked_sale_id', $sale->id)
            ->where('type', 'collection')
            ->first();
        $this->assertSame(8000.0, (float) $row->amount);
    }

    // ─── Rule 9: totals are immutable ────────────────────────────────────

    public function test_payment_does_not_rewrite_the_sale_total(): void
    {
        [$company, $admin, $product] = $this->setUpCompany();
        $customer = $this->customer($company);

        $this->actingInCompany($admin, $company)->post('/sales', $this->payload($product, [
            'customer_id' => $customer->id,
            'amount_paid' => 5000,
        ]));

        $sale = Sale::forCompany($company->id)->latest('id')->firstOrFail();
        $this->assertSame(8000.0, (float) $sale->fresh()->grand_total);

        $this->actingInCompany($admin, $company)->post('/payments/customer', [
            'transaction_type' => 'sale',
            'transaction_id' => $sale->id,
            'amount' => 3000,
            'method' => 'cash',
            'created_by' => $admin->username,
        ]);

        $sale->refresh();
        $this->assertSame(8000.0, (float) $sale->grand_total, 'total must never change');
        $this->assertSame(8000.0, (float) $sale->amount_paid);
        $this->assertSame(0.0, (float) $sale->outstanding_balance);
        $this->assertSame('paid', $sale->payment_status);
    }

    // ─── Company isolation ───────────────────────────────────────────────

    public function test_customer_from_another_company_cannot_be_attached(): void
    {
        $organization = $this->organization('CRD5');
        $companyA = $this->company($organization, 'CRD5A');
        $companyB = $this->company($organization, 'CRD5B');
        $admin = $this->user();
        $this->member($admin, $companyA, CompanyRole::Admin);
        $this->member($admin, $companyB, CompanyRole::Admin);

        $product = $this->productFor($companyA);
        $foreignCustomer = $this->customer($companyB, 'Foreign Customer');

        // The BelongsToCompany global scope fails closed, so the lookup 404s
        // before any sale is written. Isolation is enforced by the scope, not by
        // a validation message.
        $this->actingInCompany($admin, $companyA)
            ->post('/sales', $this->payload($product, [
                'customer_id' => $foreignCustomer->id,
                'amount_paid' => 5000,
            ]))
            ->assertNotFound();

        $this->assertSame(0, Sale::forCompany($companyA->id)->count());
        $this->assertSame(0, Sale::forCompany($companyB->id)->count());
    }
}
