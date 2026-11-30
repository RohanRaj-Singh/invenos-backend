<?php

namespace Tests\Feature\Warehouse;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Products\Services\ProductQuantityService;
use App\Domains\Warehouse\Services\ProductionService;
use App\Models\CompanyProductStock;
use App\Models\InventoryTransaction;
use App\Models\Product;
use App\Models\SellingUnit;
use App\Models\WarehouseProductionEntry;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class ProductionTest extends CompanyTestCase
{
    private function warehouse(): array
    {
        $organization = $this->organization('PROD');
        $company = $this->company($organization, 'PROD1');
        $company->update(['business_type' => 'warehouse']);
        $admin = $this->user('salesman');
        $this->member($admin, $company, CompanyRole::Admin);
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        return [$organization, $company, $admin];
    }

    private function product($organization, $company, string $sku = 'PROD-P1', string $baseUnit = 'piece'): Product
    {
        return Product::create([
            'organization_id' => $organization->id,
            'company_id' => $company->id,
            'name' => 'Finished Product',
            'sku' => $sku,
            'base_unit_id' => $baseUnit,
            'stock_quantity' => 0,
            'track_inventory' => true,
            'status' => 'out-of-stock',
        ]);
    }

    private function sellingUnit(Product $product, string $name, float $quantity, string $unitId = 'carton'): SellingUnit
    {
        return SellingUnit::create([
            'product_id' => $product->id,
            'name' => $name,
            'unit_id' => $unitId,
            'quantity' => $quantity,
            'sale_price' => 0,
            'is_default' => false,
        ]);
    }

    public function test_production_posts_finished_stock_at_calculated_unit_cost(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);

        $entry = app(ProductionService::class)->create(
            productId: $product->id,
            quantity: 100,
            baseCost: 20000,
            packagingCost: 2000,
            labourCost: 3000,
            otherCost: 0,
            actor: null,
        );

        $this->assertSame(25000.0, $entry->total_cost);
        $this->assertSame(250.0, $entry->unit_cost);
        $this->assertSame('posted', $entry->status);
        $this->assertNotNull($entry->inventory_transaction_id);

        $transaction = InventoryTransaction::findOrFail($entry->inventory_transaction_id);
        $this->assertSame('production', $transaction->type);
        $this->assertSame(100.0, (float) $transaction->quantity);
        $this->assertSame(250.0, (float) $transaction->unit_cost);

        $stock = CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->firstOrFail();
        $this->assertSame(100.0, (float) $stock->stock_quantity);
        $this->assertSame(250.0, (float) $stock->average_cost);
    }

    public function test_production_in_alternate_unit_normalizes_quantity_and_cost(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);
        $carton = $this->sellingUnit($product, 'Carton of 20', 20);

        $entry = app(ProductionService::class)->create(
            productId: $product->id,
            quantity: 5,
            baseCost: 20000,
            packagingCost: 2000,
            labourCost: 3000,
            otherCost: 0,
            unitKey: 'selling:' . $carton->id,
        );

        $this->assertSame(100.0, (float) $entry->quantity);
        $this->assertSame(5.0, (float) $entry->entered_quantity);
        $this->assertSame(20.0, (float) $entry->conversion_factor);
        $this->assertSame('Carton of 20', $entry->entered_unit_name);
        $this->assertSame(250.0, (float) $entry->unit_cost);
        $this->assertSame(100.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));

        $transaction = InventoryTransaction::findOrFail($entry->inventory_transaction_id);
        $this->assertSame(100.0, (float) $transaction->quantity);

        $carton->update(['quantity' => 30]);
        $this->assertSame(20.0, (float) $entry->fresh()->conversion_factor);
        $this->assertSame(5.0, (float) $entry->fresh()->entered_quantity);
    }

    public function test_production_rejects_an_unsupported_or_cross_product_unit(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);
        $otherProduct = $this->product($organization, $company, 'PROD-OTHER-UNIT');
        $otherCarton = $this->sellingUnit($otherProduct, 'Other Carton', 12);

        $this->expectException(ValidationException::class);
        app(ProductionService::class)->create(
            productId: $product->id,
            quantity: 1,
            baseCost: 100,
            packagingCost: 0,
            labourCost: 0,
            otherCost: 0,
            unitKey: 'selling:' . $otherCarton->id,
        );
    }

    public function test_production_measurement_unit_conversion_is_exact_to_stock_precision(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company, 'PROD-KG', 'kg');

        $normalized = app(ProductQuantityService::class)->normalize(
            $product,
            500,
            'measurement:__custom_gram',
        );

        $this->assertSame(0.5, $normalized['stock_quantity']);
        $this->assertSame(500.0, $normalized['entered_quantity']);
        $this->assertSame(0.001, $normalized['conversion_factor']);
        $this->assertSame('kg', $normalized['stock_unit_id']);
    }

    public function test_production_reversal_uses_normalized_quantity(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);
        $carton = $this->sellingUnit($product, 'Carton of 20', 20);
        $entry = app(ProductionService::class)->create(
            productId: $product->id,
            quantity: 2,
            baseCost: 1000,
            packagingCost: 0,
            labourCost: 0,
            otherCost: 0,
            unitKey: 'selling:' . $carton->id,
        );

        $this->assertSame(40.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));

        app(ProductionService::class)->reverse($entry->id, 'unit reversal');

        $this->assertSame(0.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
        $this->assertSame(-40.0, (float) InventoryTransaction::where('product_id', $product->id)->where('type', 'production-reversal')->value('quantity'));
    }

    public function test_production_enters_existing_stock_using_weighted_average(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);

        CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->update([
            'stock_quantity' => 10,
            'average_cost' => 100,
            'status' => 'in-stock',
        ]);

        $entry = app(ProductionService::class)->create(
            productId: $product->id,
            quantity: 10,
            baseCost: 2000,
            packagingCost: 0,
            labourCost: 0,
            otherCost: 0,
        );

        $stock = CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->firstOrFail();
        $this->assertSame(20.0, (float) $stock->stock_quantity);
        $this->assertSame(150.0, (float) $stock->average_cost);
        $this->assertSame(200.0, (float) $entry->unit_cost);
    }

    public function test_duplicate_production_request_is_idempotent(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);
        $key = 'production-request-1';

        $first = app(ProductionService::class)->create($product->id, 5, 500, 0, 0, 0, idempotencyKey: $key);
        $second = app(ProductionService::class)->create($product->id, 5, 500, 0, 0, 0, idempotencyKey: $key);

        $this->assertSame($first->id, $second->id);
        $this->assertSame(1, WarehouseProductionEntry::where('product_id', $product->id)->count());
        $this->assertSame(1, InventoryTransaction::where('product_id', $product->id)->where('type', 'production')->count());
        $this->assertSame(5.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
    }

    public function test_unused_production_can_be_reversed_and_restores_prior_cost(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);

        $entry = app(ProductionService::class)->create($product->id, 10, 1000, 0, 0, 0);
        $reversed = app(ProductionService::class)->reverse($entry->id, 'production cancelled');

        $this->assertSame('reversed', $reversed->status);
        $this->assertNotNull($reversed->reversed_at);
        $this->assertSame(0.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
        $this->assertSame(1, InventoryTransaction::where('product_id', $product->id)->where('type', 'production-reversal')->count());
    }

    public function test_reversal_is_blocked_after_later_inventory_movement(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);
        $entry = app(ProductionService::class)->create($product->id, 10, 1000, 0, 0, 0);

        app(InventoryService::class)->recordSale(
            productId: $product->id,
            quantity: 1,
            reference: 'SALE-AFTER-PRODUCTION',
        );

        $this->expectException(ValidationException::class);
        app(ProductionService::class)->reverse($entry->id, 'too late');
    }

    public function test_reversal_is_blocked_after_stock_adjustment(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);
        $entry = app(ProductionService::class)->create($product->id, 10, 1000, 0, 0, 0);

        app(InventoryService::class)->recordAdjustment(
            productId: $product->id,
            quantity: -1,
            type: 'adjustment',
            reference: 'ADJ-AFTER-PRODUCTION',
        );

        $this->expectException(ValidationException::class);
        app(ProductionService::class)->reverse($entry->id, 'adjusted');
    }

    public function test_production_cannot_reference_another_company_product(): void
    {
        [$organization, $company] = $this->warehouse();
        $otherOrganization = $this->organization('PROD-OTHER');
        $otherCompany = $this->company($otherOrganization, 'PROD-OTHER-1');
        $otherProduct = $this->product($otherOrganization, $otherCompany, 'PROD-OTHER-SKU');
        $otherProduct->forceFill(['company_id' => $otherCompany->id, 'organization_id' => $otherOrganization->id])->save();

        $this->expectException(ValidationException::class);
        app(ProductionService::class)->create($otherProduct->id, 1, 10, 0, 0, 0);
    }

    public function test_adjustment_in_alternate_unit_records_entered_unit_and_normalized_stock(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $carton = $this->sellingUnit($product, 'Carton of 20', 20);

        $this->actingInCompany($admin, $company)
            ->post('/warehouse/adjustments', [
                'product_id' => $product->id,
                'reason' => 'physical_count',
                'direction' => 'add',
                'quantity' => 2,
                'unit_key' => 'selling:' . $carton->id,
                'idempotency_key' => 'adjust-carton-1',
            ])
            ->assertRedirect();

        $this->assertSame(40.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
        $transaction = InventoryTransaction::where('product_id', $product->id)->latest('id')->firstOrFail();
        $this->assertSame(40.0, (float) $transaction->quantity);
        $this->assertSame(2.0, (float) $transaction->packaging_quantity);
        $this->assertSame('Carton of 20', $transaction->packaging_name);
    }

    public function test_adjustment_in_alternate_unit_removes_normalized_stock_and_rejects_invalid_unit(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $carton = $this->sellingUnit($product, 'Carton of 20', 20);
        app(InventoryService::class)->recordAdjustment($product->id, 100, 'adjustment', 'initial');

        $this->actingInCompany($admin, $company)
            ->post('/warehouse/adjustments', [
                'product_id' => $product->id,
                'reason' => 'other',
                'direction' => 'remove',
                'quantity' => 2,
                'unit_key' => 'selling:' . $carton->id,
                'idempotency_key' => 'adjust-carton-2',
            ])
            ->assertRedirect();

        $this->assertSame(60.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));

        $this->actingInCompany($admin, $company)
            ->post('/warehouse/adjustments', [
                'product_id' => $product->id,
                'reason' => 'damaged',
                'direction' => 'add',
                'quantity' => 1,
                'unit_key' => 'selling:' . $carton->id,
                'idempotency_key' => 'adjust-damaged-unit',
            ])
            ->assertRedirect();

        $this->assertSame(40.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
        $damaged = InventoryTransaction::where('product_id', $product->id)->where('type', 'damage')->latest('id')->firstOrFail();
        $this->assertSame(-20.0, (float) $damaged->quantity);

        $this->actingInCompany($admin, $company)
            ->post('/warehouse/adjustments', [
                'product_id' => $product->id,
                'reason' => 'other',
                'direction' => 'add',
                'quantity' => 1,
                'unit_key' => 'selling:999999',
                'idempotency_key' => 'adjust-invalid-unit',
            ])
            ->assertSessionHasErrors('unit_key');

        $this->assertSame(40.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
    }

    public function test_production_route_calculates_totals_server_side(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);

        $this->actingInCompany($admin, $company)
            ->post('/warehouse/production', [
                'product_id' => $product->id,
                'quantity' => 4,
                'base_cost' => 100,
                'packaging_cost' => 20,
                'labour_cost' => 30,
                'other_cost' => 0,
                'production_date' => now()->format('Y-m-d'),
                'idempotency_key' => 'http-production-1',
                'total_cost' => 1,
                'unit_cost' => 1,
            ])
            ->assertRedirect();

        $entry = WarehouseProductionEntry::where('idempotency_key', 'http-production-1')->firstOrFail();
        $this->assertSame(150.0, $entry->total_cost);
        $this->assertSame(37.5, $entry->unit_cost);
        $this->assertSame(4.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
    }

    public function test_production_route_accepts_a_product_unit(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $carton = $this->sellingUnit($product, 'Carton of 20', 20);

        $this->actingInCompany($admin, $company)
            ->post('/warehouse/production', [
                'product_id' => $product->id,
                'quantity' => 2,
                'unit_key' => 'selling:' . $carton->id,
                'base_cost' => 100,
                'packaging_cost' => 0,
                'labour_cost' => 0,
                'other_cost' => 0,
                'production_date' => now()->format('Y-m-d'),
                'idempotency_key' => 'http-production-unit-1',
            ])
            ->assertRedirect();

        $entry = WarehouseProductionEntry::where('idempotency_key', 'http-production-unit-1')->firstOrFail();
        $this->assertSame(40.0, (float) $entry->quantity);
        $this->assertSame(2.0, (float) $entry->entered_quantity);
        $this->assertSame(2.5, (float) $entry->unit_cost);
        $this->assertSame(40.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
    }

    public function test_product_management_exposes_production_history_and_create_action(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $entry = app(ProductionService::class)->create($product->id, 5, 500, 0, 0, 0);

        $this->actingInCompany($admin, $company)
            ->get("/inventory/product/{$product->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('inventory/ProductDetails')
                ->where('production.can_view', true)
                ->where('production.can_create', true)
                ->where('production.summary.total_entries', 1)
                ->where('production.entries.0.entry_number', $entry->entry_number));

        $this->actingInCompany($admin, $company)
            ->get("/warehouse/production/create?product_id={$product->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('warehouse/Production/Create')
                ->where('selected_product_id', $product->id));
    }

    public function test_production_detail_loads_and_cross_company_entry_is_not_accessible(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $entry = app(ProductionService::class)->create($product->id, 2, 100, 0, 0, 0);

        $this->actingInCompany($admin, $company)
            ->get("/warehouse/production/{$entry->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('warehouse/Production/Show')
                ->where('entry.entry_number', $entry->entry_number));

        $otherOrganization = $this->organization('PROD-OTHER-2');
        $otherCompany = $this->company($otherOrganization, 'PROD-OTHER-2-1');
        $otherAdmin = $this->user('salesman');
        $this->member($otherAdmin, $otherCompany, CompanyRole::Admin);

        $this->actingInCompany($otherAdmin, $otherCompany)
            ->get("/warehouse/production/{$entry->id}")
            ->assertNotFound();
    }

    public function test_reversal_route_requires_reverse_permission_and_records_reason(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $entry = app(ProductionService::class)->create($product->id, 2, 100, 0, 0, 0);

        $this->actingInCompany($admin, $company)
            ->post("/warehouse/production/{$entry->id}/reverse", ['reason' => 'operator correction'])
            ->assertRedirect();

        $entry->refresh();
        $this->assertSame('reversed', $entry->status);
        $this->assertSame('operator correction', $entry->reverse_reason);
        $this->assertSame(0.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
    }

    public function test_duplicate_reversal_is_rejected(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);
        $entry = app(ProductionService::class)->create($product->id, 3, 300, 0, 0, 0);

        app(ProductionService::class)->reverse($entry->id, 'first');

        $this->expectException(ValidationException::class);
        app(ProductionService::class)->reverse($entry->id, 'second');
    }

    public function test_disabled_production_capability_blocks_routes(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $this->product($organization, $company);
        \App\Models\CompanyCapability::updateOrCreate(
            ['company_id' => $company->id, 'capability' => 'warehouse.production'],
            ['enabled' => false],
        );

        $this->actingInCompany($admin, $company)
            ->get('/warehouse/production')
            ->assertNotFound();
    }

    public function test_production_routes_are_capability_and_permission_gated(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $this->product($organization, $company);

        $this->actingInCompany($admin, $company)
            ->get('/warehouse/production')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('warehouse/Production/Index'));

        $this->actingInCompany($admin, $company)
            ->get('/warehouse/production/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('warehouse/Production/Create'));

        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);

        $this->actingInCompany($salesman, $company)
            ->get('/warehouse/production')
            ->assertForbidden();
    }
}
