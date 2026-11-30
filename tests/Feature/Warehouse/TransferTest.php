<?php

namespace Tests\Feature\Warehouse;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Inventory\Services\InventoryService;
use App\Models\CompanyNotification;
use App\Models\InventoryTransaction;
use App\Models\Product;
use App\Models\WarehouseTransfer;
use Tests\Feature\Company\CompanyTestCase;

class TransferTest extends CompanyTestCase
{
    private function context(): array
    {
        $organization = $this->organization('TRF');
        $warehouse = $this->company($organization, 'WH');
        $warehouse->update(['business_type' => 'warehouse']);
        $retail = $this->company($organization, 'RT');
        $admin = $this->user('salesman');
        $this->member($admin, $warehouse, CompanyRole::Admin);
        $this->member($admin, $retail, CompanyRole::Admin);

        return [$organization, $warehouse, $retail, $admin];
    }

    private function product($organization, $company, string $sku, float $cost = 0, float $stockQuantity = 100): Product
    {
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $product = Product::create([
            'organization_id' => $organization->id,
            'company_id' => $company->id,
            'name' => "Product {$sku}",
            'sku' => $sku,
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'track_inventory' => true,
            'default_purchase_cost' => $cost ?: null,
        ]);

        $product->sellingUnits()->create([
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 0,
            'is_default' => true,
        ]);

        if ($stockQuantity > 0) {
            app(InventoryService::class)->recordOpeningStock($product->id, $stockQuantity, $cost ?: null, 'test');
        }

        return $product->fresh();
    }

    private function send($admin, $warehouse, $retail, Product $source, float $quantity = 100, float $cost = 500): WarehouseTransfer
    {
        $this->actingInCompany($admin, $warehouse)
            ->post('/transfers', [
                'destination_company_id' => $retail->id,
                'items' => [[
                    'source_product_id' => $source->id,
                    'quantity' => $quantity,
                    'transfer_unit_cost' => $cost,
                ]],
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        return WarehouseTransfer::latest('id')->firstOrFail();
    }

    public function test_sending_stock_moves_both_sides_in_one_action(): void
    {
        [$organization, $warehouse, $retail, $admin] = $this->context();
        $source = $this->product($organization, $warehouse, 'WH-SEND', 500);

        $transfer = $this->send($admin, $warehouse, $retail, $source);

        $this->assertSame(WarehouseTransfer::STATUS_SENT, $transfer->status);
        $this->assertSame(0.0, (float) Product::forCompany($warehouse->id)->find($source->id)->stock_quantity);

        $received = Product::forCompany($retail->id)->where('sku', 'WH-SEND')->firstOrFail();
        $this->assertSame(100.0, (float) $received->stock_quantity);
        $this->assertSame(500.0, (float) $received->average_cost);

        $this->assertSame(1, InventoryTransaction::forCompany($warehouse->id)->where('product_id', $source->id)->where('type', 'transfer-out')->count());
        $this->assertSame(1, InventoryTransaction::forCompany($retail->id)->where('product_id', $received->id)->where('type', 'transfer-in')->count());
        $this->assertSame(1, CompanyNotification::where('company_id', $retail->id)->where('transfer_id', $transfer->id)->count());
    }

    public function test_destination_confirms_and_source_is_notified(): void
    {
        [$organization, $warehouse, $retail, $admin] = $this->context();
        $source = $this->product($organization, $warehouse, 'WH-ACK', 500);
        $transfer = $this->send($admin, $warehouse, $retail, $source);

        $this->actingInCompany($admin, $retail)
            ->post("/transfers/{$transfer->id}/confirm")
            ->assertRedirect()
            ->assertSessionHas('success');

        $transfer->refresh();
        $this->assertSame(WarehouseTransfer::STATUS_CONFIRMED, $transfer->status);
        $this->assertSame($admin->id, $transfer->confirmed_by);
        $this->assertNotNull($transfer->confirmed_at);
        $this->assertSame(1, CompanyNotification::where('company_id', $warehouse->id)->where('transfer_id', $transfer->id)->count());
    }

    public function test_sending_is_idempotent(): void
    {
        [$organization, $warehouse, $retail, $admin] = $this->context();
        $source = $this->product($organization, $warehouse, 'WH-IDEM', 500);
        $payload = [
            'destination_company_id' => $retail->id,
            'idempotency_key' => 'send-once',
            'items' => [['source_product_id' => $source->id, 'quantity' => 10, 'transfer_unit_cost' => 500]],
        ];

        foreach ([1, 2] as $attempt) {
            $this->actingInCompany($admin, $warehouse)->post('/transfers', $payload)->assertRedirect();
        }

        $this->assertSame(1, WarehouseTransfer::count());
        $this->assertSame(90.0, (float) Product::forCompany($warehouse->id)->find($source->id)->stock_quantity);
        $this->assertSame(10.0, (float) Product::forCompany($retail->id)->where('sku', 'WH-IDEM')->value('stock_quantity'));
    }

    public function test_source_does_not_need_to_confirm_and_retail_cannot_send(): void
    {
        [$organization, $warehouse, $retail, $admin] = $this->context();
        $source = $this->product($organization, $warehouse, 'WH-AUTH', 500);
        $transfer = $this->send($admin, $warehouse, $retail, $source);

        $this->actingInCompany($admin, $warehouse)
            ->post("/transfers/{$transfer->id}/confirm")
            ->assertForbidden();

        $this->actingInCompany($admin, $retail)
            ->post('/transfers', [
                'destination_company_id' => $retail->id,
                'items' => [['source_product_id' => $source->id, 'quantity' => 1, 'transfer_unit_cost' => 500]],
            ])
            ->assertNotFound();
    }

    public function test_unauthorized_retail_user_cannot_confirm(): void
    {
        [$organization, $warehouse, $retail, $admin] = $this->context();
        $source = $this->product($organization, $warehouse, 'WH-NOAUTH', 500);
        $transfer = $this->send($admin, $warehouse, $retail, $source);

        $employee = $this->user('salesman');
        $this->member($employee, $retail, CompanyRole::Salesman);

        $this->actingInCompany($employee, $retail)
            ->post("/transfers/{$transfer->id}/confirm")
            ->assertForbidden();
    }

    public function test_transfer_records_the_entered_unit_and_stock_unit(): void
    {
        [$organization, $warehouse, $retail, $admin] = $this->context();

        app(CompanyContext::class)->set($warehouse, collect([$warehouse]), CompanyRole::Admin);

        // Sold in cartons of 12 but stocked in pieces.
        $source = $this->product($organization, $warehouse, 'WH-UNIT-SRC', 10);
        $source->sellingUnits()->create([
            'name' => 'Carton',
            'unit_id' => 'piece',
            'quantity' => 12,
            'sale_price' => 150,
            'is_default' => false,
        ]);
        $cartonKey = 'selling:'.$source->sellingUnits()->where('name', 'Carton')->value('id');

        $this->actingInCompany($admin, $warehouse)
            ->post('/transfers', [
                'destination_company_id' => $retail->id,
                'items' => [[
                    'source_product_id' => $source->id,
                    'quantity' => 5,
                    'unit_key' => $cartonKey,
                    'transfer_unit_cost' => 10,
                ]],
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $item = WarehouseTransfer::latest('id')->firstOrFail()->items()->firstOrFail();

        $this->assertSame(5.0, (float) $item->entered_quantity);
        $this->assertSame('Carton', $item->entered_unit_name);
        $this->assertSame(12.0, (float) $item->conversion_factor);
        $this->assertSame(60.0, (float) $item->quantity_dispatched);
        $this->assertSame('Piece', $item->stock_unit_name);
        $this->assertSame('5 Carton', $item->displayEnteredQuantity());

        $this->assertSame(60.0, (float) Product::forCompany($retail->id)->where('sku', 'WH-UNIT-SRC')->value('stock_quantity'));
    }

    public function test_destination_unit_difference_is_converted_on_receipt(): void
    {
        [$organization, $warehouse, $retail, $admin] = $this->context();

        app(CompanyContext::class)->set($warehouse, collect([$warehouse]), CompanyRole::Admin);
        $source = $this->product($organization, $warehouse, 'WH-CONV', 100);

        // Destination already stocks the same SKU in grams.
        app(CompanyContext::class)->set($retail, collect([$retail]), CompanyRole::Admin);
        Product::create([
            'organization_id' => $retail->organization_id,
            'company_id' => $retail->id,
            'name' => 'Converted Product',
            'sku' => 'WH-CONV',
            'base_unit_id' => 'g',
            'track_inventory' => true,
            'stock_quantity' => 0,
        ]);

        // Source is stocked in kg, so 2 kg must become 2000 g.
        Product::forCompany($warehouse->id)->whereKey($source->id)->update(['base_unit_id' => 'kg']);

        $this->actingInCompany($admin, $warehouse)
            ->post('/transfers', [
                'destination_company_id' => $retail->id,
                'items' => [[
                    'source_product_id' => $source->id,
                    'quantity' => 2,
                    'transfer_unit_cost' => 100,
                ]],
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $item = WarehouseTransfer::latest('id')->firstOrFail()->items()->firstOrFail();

        $this->assertSame('kg', $item->stock_unit_id);
        $this->assertSame('g', $item->destination_unit_id);
        $this->assertSame(1000.0, (float) $item->destination_unit_factor);
        $this->assertSame(2000.0, (float) $item->destinationQuantity());

        $this->assertSame(2000.0, (float) Product::forCompany($retail->id)->where('sku', 'WH-CONV')->value('stock_quantity'));
    }

    public function test_reversal_removes_the_converted_destination_quantity(): void
    {
        [$organization, $warehouse, $retail, $admin] = $this->context();

        app(CompanyContext::class)->set($warehouse, collect([$warehouse]), CompanyRole::Admin);
        $source = $this->product($organization, $warehouse, 'WH-REV-UNIT', 100);

        $this->actingInCompany($admin, $warehouse)
            ->post('/transfers', [
                'destination_company_id' => $retail->id,
                'items' => [[
                    'source_product_id' => $source->id,
                    'quantity' => 10,
                    'transfer_unit_cost' => 100,
                ]],
            ])
            ->assertRedirect();

        $transfer = WarehouseTransfer::latest('id')->firstOrFail();

        $this->assertSame(10.0, (float) Product::forCompany($retail->id)->where('sku', 'WH-REV-UNIT')->value('stock_quantity'));

        $this->actingInCompany($admin, $warehouse)
            ->post("/transfers/{$transfer->id}/cancel", ['reason' => 'Wrong product'])
            ->assertRedirect();

        $this->assertSame(0.0, (float) Product::forCompany($retail->id)->where('sku', 'WH-REV-UNIT')->value('stock_quantity'));
        $this->assertSame(100.0, (float) Product::forCompany($warehouse->id)->find($source->id)->stock_quantity);
    }

    public function test_reversal_returns_stock_to_source(): void
    {
        [$organization, $warehouse, $retail, $admin] = $this->context();
        $source = $this->product($organization, $warehouse, 'WH-REV', 500);
        $transfer = $this->send($admin, $warehouse, $retail, $source, 40);

        $this->actingInCompany($admin, $warehouse)
            ->post("/transfers/{$transfer->id}/cancel", ['reason' => 'Sent by mistake'])
            ->assertRedirect();

        $this->assertSame(WarehouseTransfer::STATUS_CANCELLED, $transfer->fresh()->status);
        $this->assertSame(100.0, (float) Product::forCompany($warehouse->id)->find($source->id)->stock_quantity);
        $this->assertSame(0.0, (float) Product::forCompany($retail->id)->where('sku', 'WH-REV')->value('stock_quantity'));
    }

    public function test_sending_rejects_insufficient_stock(): void
    {
        [$organization, $warehouse, $retail, $admin] = $this->context();
        $source = $this->product($organization, $warehouse, 'WH-LOW', 500, 5);

        $this->actingInCompany($admin, $warehouse)
            ->post('/transfers', [
                'destination_company_id' => $retail->id,
                'items' => [['source_product_id' => $source->id, 'quantity' => 50, 'transfer_unit_cost' => 500]],
            ])
            ->assertSessionHasErrors();

        $this->assertSame(0, WarehouseTransfer::count());
        $this->assertSame(5.0, (float) Product::forCompany($warehouse->id)->find($source->id)->stock_quantity);
    }

    public function test_transfer_screens_render_for_both_companies(): void
    {
        [$organization, $warehouse, $retail, $admin] = $this->context();
        $source = $this->product($organization, $warehouse, 'WH-SCREENS', 500);
        $transfer = $this->send($admin, $warehouse, $retail, $source);

        foreach ([$warehouse, $retail] as $company) {
            $this->actingInCompany($admin, $company)
                ->get('/transfers')
                ->assertOk()
                ->assertInertia(fn ($page) => $page->component('warehouse/Transfers/Index'));

            $this->actingInCompany($admin, $company)
                ->get("/transfers/{$transfer->id}")
                ->assertOk()
                ->assertInertia(fn ($page) => $page->component('warehouse/Transfers/Show'));
        }

        $this->actingInCompany($admin, $warehouse)
            ->get('/transfers/create')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('warehouse/Transfers/Create'));
    }
}
