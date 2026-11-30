<?php

namespace Tests\Feature\Warehouse;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Company\Services\CompanyCapabilityService;
use App\Models\InventoryTransaction;
use App\Models\Product;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class WarehouseOperationsTest extends CompanyTestCase
{
    private function warehouse(): array
    {
        $organization = $this->organization('WH');
        $company = $this->company($organization, 'WH1');
        $company->update(['business_type' => 'warehouse']);
        $admin = $this->user('salesman');
        $this->member($admin, $company, CompanyRole::Admin);

        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        return [$organization, $company, $admin];
    }

    private function product($organization, $company, string $sku = 'WH-P1'): Product
    {
        return Product::create([
            'organization_id' => $organization->id,
            'company_id' => $company->id,
            'name' => 'Warehouse Product',
            'sku' => $sku,
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'track_inventory' => true,
            'status' => 'out-of-stock',
        ]);
    }

    public function test_warehouse_dashboard_uses_backend_stock_data(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $this->product($organization, $company);

        $this->actingInCompany($admin, $company)
            ->get('/warehouse')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('warehouse/Dashboard')
                ->where('summary.total_products', 1)
                ->where('businessType', 'warehouse'));
    }

    public function test_stock_adjustment_is_auditable_and_uses_inventory(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);

        $this->actingInCompany($admin, $company)
            ->post('/warehouse/adjustments', [
                'product_id' => $product->id,
                'reason' => 'physical_count',
                'direction' => 'add',
                'quantity' => 5,
                'notes' => 'Opening count',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $transaction = InventoryTransaction::where('product_id', $product->id)->firstOrFail();

        $this->assertSame('adjustment', $transaction->type);
        $this->assertSame(5.0, (float) $transaction->quantity);
        $this->assertSame(0.0, (float) $transaction->previous_balance);
        $this->assertSame(5.0, (float) $transaction->running_balance);
        $this->assertStringContainsString('physical count', (string) $transaction->notes);
        $this->assertSame($admin->username, $transaction->user);
    }

    public function test_warehouse_purchase_uses_canonical_service_and_posts_stock_once(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company, 'WH-PURCHASE');
        $supplier = \App\Models\Contact::create([
            'company_id' => $company->id,
            'roles' => ['supplier'],
            'type' => 'organization',
            'name' => 'Warehouse Supplier',
            'phone' => '0300000000',
        ]);

        $this->actingInCompany($admin, $company)
            ->post('/purchases', [
                'invoice_ref' => 'WH-PUR-1',
                'supplier_id' => $supplier->id,
                'date' => now()->toDateString(),
                'items' => [[
                    'product_id' => $product->id,
                    'purchase_pack_name' => 'Piece',
                    'purchase_pack_qty' => 1,
                    'purchase_quantity' => 4,
                    'unit_cost' => 25,
                    'total_cost' => 100,
                ]],
                'amount_paid' => 100,
                'payment_method' => 'cash',
                'payment_status' => 'paid',
                'status' => 'received',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertSame(1, InventoryTransaction::where('product_id', $product->id)->where('type', 'purchase')->count());
        $this->assertSame(4.0, (float) InventoryTransaction::where('product_id', $product->id)->where('type', 'purchase')->value('quantity'));
        $this->assertSame(4.0, (float) \App\Models\CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
    }

    public function test_duplicate_adjustment_request_is_idempotent(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company, 'WH-IDEMP');

        foreach ([1, 2] as $attempt) {
            $this->actingInCompany($admin, $company)
                ->post('/warehouse/adjustments', [
                    'product_id' => $product->id,
                    'reason' => 'found',
                    'direction' => 'add',
                    'quantity' => 3,
                    'idempotency_key' => 'adjustment-request-1',
                ])
                ->assertRedirect()
                ->assertSessionHasNoErrors();
        }

        $this->assertSame(1, InventoryTransaction::where('product_id', $product->id)->count());
        $this->assertSame(3.0, (float) InventoryTransaction::where('product_id', $product->id)->value('quantity'));
    }

    public function test_cross_company_product_cannot_be_adjusted(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $otherOrganization = $this->organization('OTHER');
        $otherCompany = $this->company($otherOrganization, 'OTHER1');
        $otherProduct = $this->product($otherOrganization, $otherCompany, 'OTHER-SKU');
        $otherProduct->forceFill([
            'company_id' => $otherCompany->id,
            'organization_id' => $otherOrganization->id,
        ])->save();

        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/warehouse/adjustments', [
                'product_id' => $otherProduct->id,
                'reason' => 'physical_count',
                'direction' => 'add',
                'quantity' => 2,
            ])
            ->assertSessionHasErrors('product_id');

        $this->assertSame(0, InventoryTransaction::where('product_id', $otherProduct->id)->count());
    }

    public function test_retail_company_cannot_open_warehouse_dashboard(): void
    {
        $organization = $this->organization('RETAIL');
        $company = $this->company($organization, 'R1');
        $admin = $this->user('salesman');
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->get('/warehouse')
            ->assertNotFound();
    }

    public function test_warehouse_requires_warehouse_permission(): void
    {
        [$organization, $company] = $this->warehouse();
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);

        $this->actingInCompany($salesman, $company)
            ->get('/warehouse')
            ->assertForbidden();
    }

    public function test_disabled_warehouse_capability_blocks_dashboard(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        app(CompanyCapabilityService::class)->setEnabled($company, 'warehouse.core', false);

        $this->actingInCompany($admin, $company)
            ->get('/warehouse')
            ->assertNotFound();
    }

    public function test_warehouse_reports_are_company_scoped(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $this->product($organization, $company);

        $this->actingInCompany($admin, $company)
            ->get('/warehouse/reports')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('warehouse/Reports')
                ->where('report.summary.total_products', 1)
                ->has('report.products'));
    }
}
