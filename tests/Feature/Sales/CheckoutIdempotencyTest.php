<?php

namespace Tests\Feature\Sales;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Inventory\Services\CompanyStockService;
use App\Domains\Sales\DTOs\CreateSaleData;
use App\Domains\Sales\Exceptions\CheckoutIdempotencyConflictException;
use App\Domains\Sales\Services\SaleService;
use App\Models\Contact;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\Feature\Company\CompanyTestCase;

class CheckoutIdempotencyTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_same_key_and_payload_returns_the_same_sale_without_duplicate_effects(): void
    {
        [$company, $user, $product, $unit] = $this->scenario();
        $customer = $this->customer($company);
        $key = (string) Str::uuid();
        $payload = $this->payload($product, $unit, $customer, $key);

        $first = $this->actingInCompany($user, $company)->post('/sales', $payload);
        $sale = Sale::forCompany($company->id)->firstOrFail();
        $first->assertRedirect(route('sales.show', $sale->id));

        $second = $this->actingInCompany($user, $company)->post('/sales', $payload);
        $second->assertRedirect(route('sales.show', $sale->id));

        $this->assertSame(1, Sale::forCompany($company->id)->count());
        $this->assertSame(1, DB::table('inventory_transactions')->where('type', 'sale')->count());
        $this->assertSame(1, DB::table('financial_transactions')->where('type', 'collection')->count());
        $this->assertSame($key, Sale::forCompany($company->id)->firstOrFail()->checkout_key);
    }

    public function test_same_key_with_different_payload_is_rejected(): void
    {
        [$company, $user, $product, $unit] = $this->scenario();
        $customer = $this->customer($company);
        $key = (string) Str::uuid();

        $this->actingInCompany($user, $company)
            ->post('/sales', $this->payload($product, $unit, $customer, $key, 1))
            ->assertRedirect();

        $sale = Sale::forCompany($company->id)->firstOrFail();

        $this->actingInCompany($user, $company)
            ->post('/sales', $this->payload($product, $unit, $customer, $key, 2))
            ->assertStatus(409);

        $this->assertSame(1, Sale::forCompany($company->id)->count());
        $this->assertSame(1, DB::table('inventory_transactions')->where('type', 'sale')->count());
        $this->assertSame($sale->id, Sale::forCompany($company->id)->firstOrFail()->id);
    }

    public function test_a_failed_transaction_does_not_consume_the_checkout_key(): void
    {
        [$company, , $product, $unit] = $this->scenario(false);
        $customer = $this->customer($company);
        $key = (string) Str::uuid();
        $payload = [
            'invoice_number' => 'INV-IDEMPOTENT-RETRY',
            'customer_id' => $customer->id,
            'date' => now()->toDateString(),
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 2,
                'packaging_quantity' => 2,
                'unit_price' => 100,
                'total' => 200,
                'selling_unit_id' => $unit->id,
            ]],
            'amount_paid' => 200,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
        ];

        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        try {
            app(SaleService::class)->create(CreateSaleData::fromRequest($payload), false, $key);
            $this->fail('The first sale should have failed due to insufficient stock.');
        } catch (\InvalidArgumentException) {
            // Expected: the transaction rolled back.
        }

        $this->assertSame(0, Sale::forCompany($company->id)->count());

        app(CompanyStockService::class)->getOrCreate($product->id);
        DB::table('company_product_stock')
            ->where('company_id', $company->id)
            ->where('product_id', $product->id)
            ->update(['stock_quantity' => 10, 'status' => 'in-stock']);

        $sale = app(SaleService::class)->create(CreateSaleData::fromRequest($payload), false, $key);

        $this->assertSame(1, Sale::forCompany($company->id)->count());
        $this->assertSame($sale->id, Sale::forCompany($company->id)->firstOrFail()->id);
        $this->assertSame(1, DB::table('inventory_transactions')->where('type', 'sale')->count());
    }

    public function test_same_key_in_another_company_creates_a_company_scoped_sale(): void
    {
        [$companyA, $user, $product, $unit] = $this->scenario();
        $companyB = $this->company($companyA->organization, 'IDEM-B');
        $this->member($user, $companyB, CompanyRole::Admin);

        // Company B owns its own product; it may not reuse company A's.
        $productB = Product::create([
            'organization_id' => $companyA->organization_id,
            'name' => 'Idempotent Product B',
            'sku' => 'IDEMB-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 10,
            'track_inventory' => true,
            'allow_negative_stock' => false,
        ]);
        $productB->forceFill(['company_id' => $companyB->id])->save();
        $unitB = SellingUnit::create([
            'product_id' => $productB->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);

        app(CompanyContext::class)->set($companyB, collect([$companyB]), CompanyRole::Admin);
        app(CompanyStockService::class)->getOrCreate($productB->id);
        DB::table('company_product_stock')
            ->where('company_id', $companyB->id)
            ->where('product_id', $productB->id)
            ->update(['stock_quantity' => 10, 'status' => 'in-stock']);

        $customerA = $this->customer($companyA);
        $customerB = $this->customer($companyB);
        $key = (string) Str::uuid();

        $this->actingInCompany($user, $companyA)
            ->post('/sales', $this->payload($product, $unit, $customerA, $key))
            ->assertRedirect();

        $this->actingInCompany($user, $companyB)
            ->post('/sales', $this->payload($productB, $unitB, $customerB, $key))
            ->assertRedirect();

        $this->assertSame(1, Sale::forCompany($companyA->id)->count());
        $this->assertSame(1, Sale::forCompany($companyB->id)->count());
        $this->assertSame($key, Sale::forCompany($companyA->id)->firstOrFail()->checkout_key);
        $this->assertSame($key, Sale::forCompany($companyB->id)->firstOrFail()->checkout_key);
    }

    public function test_direct_conflict_exception_is_used_for_changed_payload(): void
    {
        [$company, , $product, $unit] = $this->scenario();
        $customer = $this->customer($company);
        $key = (string) Str::uuid();

        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $first = $this->payload($product, $unit, $customer, $key, 1);
        $first['invoice_number'] = 'INV-IDEM-DIRECT-1';
        $base = CreateSaleData::fromRequest($first);
        app(SaleService::class)->create($base, false, $key);

        $changed = $this->payload($product, $unit, $customer, $key, 2);
        $changed['invoice_number'] = 'INV-IDEM-DIRECT-2';

        $this->expectException(CheckoutIdempotencyConflictException::class);
        app(SaleService::class)->create(CreateSaleData::fromRequest($changed), false, $key);
    }

    private function scenario(bool $withStock = true): array
    {
        $organization = $this->organization('IDEM');
        $company = $this->company($organization, 'IDEM-A');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);

        $product = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Idempotent Product',
            'sku' => 'IDEM-'.uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => $withStock ? 10 : 0,
            'track_inventory' => true,
            'allow_negative_stock' => false,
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

        if ($withStock) {
            app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);
            app(CompanyStockService::class)->getOrCreate($product->id);
            DB::table('company_product_stock')
                ->where('company_id', $company->id)
                ->where('product_id', $product->id)
                ->update(['stock_quantity' => 10, 'status' => 'in-stock']);
        }
        return [$company, $user, $product, $unit];
    }

    private function customer($company): Contact
    {
        return Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Customer',
            'phone' => '0300-1',
        ]);
    }

    private function payload(
        Product $product,
        SellingUnit $unit,
        Contact $customer,
        string $key,
        int $quantity = 1,
    ): array {
        return [
            'checkout_idempotency_key' => $key,
            'customer_id' => $customer->id,
            'date' => now()->toDateString(),
            'items' => [[
                'product_id' => $product->id,
                'quantity' => $quantity,
                'packaging_quantity' => $quantity,
                'unit_price' => 100,
                'total' => 100 * $quantity,
                'selling_unit_id' => $unit->id,
                'discount_pct' => 0,
            ]],
            'amount_paid' => 100 * $quantity,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'source' => 'pos',
        ];
    }
}
