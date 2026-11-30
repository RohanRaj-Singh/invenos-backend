<?php

namespace Tests\Feature\Warehouse;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Purchasing\DTOs\CreatePurchaseData;
use App\Domains\Purchasing\DTOs\PurchaseItemData;
use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Purchasing\Services\PurchaseService;
use App\Domains\Sales\DTOs\CreateSaleData;
use App\Domains\Sales\DTOs\SaleItemData;
use App\Domains\Sales\Services\SaleService;
use App\Domains\Settings\Services\CompanySettingService;
use App\Domains\Settings\Services\SettingService;
use App\Domains\Warehouse\Services\ProductionService;
use App\Models\CompanyProductStock;
use App\Models\Contact;
use App\Models\AuditLog;
use App\Models\FinancialTransaction;
use App\Models\InventoryTransaction;
use App\Models\Product;
use App\Models\PurchaseBill;
use App\Models\ReturnModel;
use App\Models\Sale;
use App\Models\SellingUnit;
use App\Models\WarehouseProductionEntry;
use App\Services\Lifecycle\RecordLifecycleService;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Executable business scenarios for the operational audit. These tests record
 * current behavior, including observed defects. They do not implement fixes.
 */
class RealWorldSimulationTest extends CompanyTestCase
{
    private function warehouse(): array
    {
        $organization = $this->organization('SIM');
        $company = $this->company($organization, 'SIM1');
        $company->update(['business_type' => 'warehouse']);
        $admin = $this->user('salesman');
        $this->member($admin, $company, CompanyRole::Admin);
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        return [$organization, $company, $admin];
    }

    private function product($organization, $company, string $sku = 'SIM-P1', string $baseUnit = 'piece'): Product
    {
        $product = Product::create([
            'organization_id' => $organization->id,
            'company_id' => $company->id,
            'name' => 'Simulation Product',
            'sku' => $sku,
            'base_unit_id' => $baseUnit,
            'stock_quantity' => 0,
            'track_inventory' => true,
            'status' => 'out-of-stock',
        ]);

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => $baseUnit,
            'quantity' => 1,
            'sale_price' => 150,
            'is_default' => true,
        ]);

        return $product;
    }

    private function supplier($company): Contact
    {
        return Contact::create([
            'company_id' => $company->id,
            'type' => 'organization',
            'roles' => ['supplier'],
            'name' => 'Simulation Supplier',
            'phone' => '0300-0000001',
        ]);
    }

    private function customer($company): Contact
    {
        return Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Simulation Customer',
            'phone' => '0300-0000002',
        ]);
    }

    private function purchase(
        Product $product,
        Contact $supplier,
        string $reference,
        float $quantity,
        float $unitCost,
        float $amountPaid,
        float $packQty = 1,
    ): PurchaseBill {
        return app(PurchaseService::class)->create(new CreatePurchaseData(
            invoiceRef: $reference,
            supplierId: $supplier->id,
            date: now()->format('Y-m-d'),
            items: [new PurchaseItemData(
                productId: $product->id,
                productName: $product->name,
                purchasePackQty: $packQty,
                purchaseQuantity: $quantity,
                unitCost: $unitCost,
                totalCost: $unitCost * $quantity,
                packName: $packQty > 1 ? 'Pack' : 'Piece',
            )],
            discount: 0,
            amountPaid: $amountPaid,
            paymentMethod: 'cash',
            paymentStatus: 'paid',
            status: 'received',
            notes: null,
            createdBy: 'simulation',
        ));
    }

    private function sale(Product $product, Contact $customer, string $invoice, float $quantity, float $unitPrice, float $amountPaid, $actor): Sale
    {
        $sellingUnit = $product->sellingUnits()->where('is_default', true)->firstOrFail();

        return app(SaleService::class)->create(
            new CreateSaleData(
                invoiceNumber: $invoice,
                customerId: $customer->id,
                customerName: $customer->name,
                date: now()->format('Y-m-d'),
                items: [new SaleItemData(
                    productId: $product->id,
                    productName: $product->name,
                    packagingQuantity: $quantity,
                    baseUnitQuantity: 1,
                    baseQuantity: $quantity,
                    unitPrice: $unitPrice,
                    total: $quantity * $unitPrice,
                    packagingName: 'Piece',
                    discountPct: 0,
                    category: 'General',
                    sellingUnitId: $sellingUnit->id,
                )],
                discount: 0,
                amountPaid: $amountPaid,
                paymentMethod: 'cash',
                paymentStatus: 'paid',
                source: 'pos',
                notes: null,
                createdBy: 'simulation',
            ),
            actor: $actor,
            salesmanId: $actor->id,
        );
    }

    public function test_wh008_purchase_to_sale_reconciles_stock_and_outstanding_balances(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);
        $customer = $this->customer($company);

        $purchase = $this->purchase($product, $supplier, 'SIM-PUR-1', 100, 100, 4000);
        $sale = $this->sale($product, $customer, 'SIM-SALE-1', 30, 150, 2000, $admin);

        $stock = CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->firstOrFail();
        $this->assertSame(70.0, (float) $stock->stock_quantity);
        $this->assertSame(100.0, (float) $stock->average_cost);
        $this->assertSame(6000.0, (float) $purchase->outstanding_balance);
        $this->assertSame(2500.0, (float) $sale->outstanding_balance);
        $this->assertSame(100.0, (float) $sale->items->first()->cost_price);
        $this->assertSame(70.0, (float) InventoryTransaction::where('product_id', $product->id)->latest('id')->value('running_balance'));
    }

    public function test_wh003_opening_stock_with_cost_enters_average_valuation(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);

        app(\App\Domains\Inventory\Services\InventoryService::class)
            ->recordOpeningStock($product->id, 10, 25);

        $stock = CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->firstOrFail();
        $this->assertSame(10.0, (float) $stock->stock_quantity);
        $this->assertSame(25.0, (float) $stock->average_cost);
        $this->assertSame(0.0, (float) $stock->uncosted_qty);
    }

    public function test_wh012_multiple_purchase_costs_use_weighted_average(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);

        $this->purchase($product, $supplier, 'SIM-PUR-2A', 100, 100, 0);
        $this->purchase($product, $supplier, 'SIM-PUR-2B', 100, 120, 0);

        $stock = CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->firstOrFail();
        $this->assertSame(200.0, (float) $stock->stock_quantity);
        $this->assertSame(110.0, (float) $stock->average_cost);
    }

    public function test_wh011_production_units_and_sale_use_normalized_stock_cost(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $carton = SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Carton of 20',
            'unit_id' => 'carton',
            'quantity' => 20,
            'sale_price' => 5000,
            'is_default' => false,
        ]);
        $customer = $this->customer($company);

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
        $this->assertSame(250.0, (float) $entry->unit_cost);
        $this->assertSame(100.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));

        $sale = $this->sale($product, $customer, 'SIM-SALE-2', 20, 150, 3000, $admin);
        $this->assertSame(80.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
        $this->assertSame(250.0, (float) $sale->items->first()->cost_price);
    }

    public function test_wh032_purchase_price_automation_is_opt_in_and_uses_stock_unit_cost(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);
        $carton = SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Carton of 20',
            'unit_id' => 'carton',
            'quantity' => 20,
            'sale_price' => 5000,
            'is_default' => false,
        ]);

        $this->assertFalse(app(CompanySettingService::class)->get($company)['production']['update_purchase_price_from_cost']);

        app(CompanySettingService::class)->update($company, [
            'production' => ['update_purchase_price_from_cost' => true],
        ]);

        $entry = app(ProductionService::class)->create(
            productId: $product->id,
            quantity: 5,
            baseCost: 20000,
            packagingCost: 0,
            labourCost: 0,
            otherCost: 0,
            unitKey: 'selling:' . $carton->id,
            actor: null,
        );

        $product->refresh();
        $this->assertSame(200.0, (float) $product->default_purchase_cost);
        $this->assertTrue((bool) app(CompanySettingService::class)->get($company)['production']['update_purchase_price_from_cost']);
        $this->assertDatabaseHas('audit_logs', [
            'event' => 'production.purchase_price_updated',
            'auditable_type' => Product::class,
            'auditable_id' => $product->id,
        ]);
        $this->assertSame(200.0, (float) $entry->unit_cost);
    }

    public function test_wh032_disabled_policy_preserves_existing_purchase_price(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);
        $product->update(['default_purchase_cost' => 777]);

        app(ProductionService::class)->create($product->id, 5, 500, 0, 0, 0);

        $this->assertSame(777.0, (float) $product->fresh()->default_purchase_cost);
    }

    public function test_wh032_reversal_does_not_restore_an_old_purchase_price(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);
        app(CompanySettingService::class)->update($company, [
            'production' => ['update_purchase_price_from_cost' => true],
        ]);

        $entry = app(ProductionService::class)->create($product->id, 10, 1000, 0, 0, 0);
        $this->assertSame(100.0, (float) $product->fresh()->default_purchase_cost);

        $product->update(['default_purchase_cost' => 777]);
        app(ProductionService::class)->reverse($entry->id, 'price should remain');

        $this->assertSame(777.0, (float) $product->fresh()->default_purchase_cost);
    }

    public function test_wh028_zero_cost_production_is_rejected_without_stock(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);

        $this->expectException(\Illuminate\Validation\ValidationException::class);
        app(ProductionService::class)->create(
            productId: $product->id,
            quantity: 5,
            baseCost: 0,
            packagingCost: 0,
            labourCost: 0,
            otherCost: 0,
        );
    }

    public function test_wh020_insufficient_stock_sale_is_rejected_without_moving_stock(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);
        $customer = $this->customer($company);

        $this->purchase($product, $supplier, 'SIM-PUR-3', 3, 100, 0);
        $product->update(['allow_negative_stock' => true]);

        $this->expectException(\InvalidArgumentException::class);
        $this->sale($product, $customer, 'SIM-SALE-3', 10, 150, 1500, $admin);
    }

    public function test_negative_stock_is_allowed_only_when_company_explicitly_enables_it(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);
        $customer = $this->customer($company);

        app(CompanySettingService::class)->update($company, [
            'inventory' => ['allow_negative_stock' => true],
        ]);

        $this->purchase($product, $supplier, 'SIM-PUR-NEG', 3, 100, 0);
        $this->sale($product, $customer, 'SIM-SALE-NEG', 10, 150, 1500, $admin);

        $this->assertSame(-7.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
    }

    public function test_transaction_genealogy_links_purchase_sale_and_inventory(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);
        $customer = $this->customer($company);

        $purchase = $this->purchase($product, $supplier, 'SIM-GEN-PUR', 100, 100, 4000);
        $sale = $this->sale($product, $customer, 'SIM-GEN-SALE', 30, 150, 2000, $admin);

        $purchaseMovement = InventoryTransaction::where('reference', 'SIM-GEN-PUR')->firstOrFail();
        $this->assertSame('purchase', $purchaseMovement->type);
        $this->assertSame('purchase', $purchaseMovement->reference_type);
        $this->assertSame($purchase->id, $purchaseMovement->reference_id);
        $this->assertSame(100.0, (float) $purchaseMovement->quantity);
        $this->assertDatabaseHas('financial_transactions', [
            'linked_purchase_id' => $purchase->id,
            'type' => 'payout',
        ]);

        $saleMovement = InventoryTransaction::where('reference', 'SIM-GEN-SALE')->firstOrFail();
        $this->assertSame('sale', $saleMovement->type);
        $this->assertSame('sale', $saleMovement->reference_type);
        $this->assertSame($sale->id, $saleMovement->reference_id);
        $this->assertSame(-30.0, (float) $saleMovement->quantity);
        $this->assertSame(100.0, (float) $sale->items->first()->cost_price);
        $this->assertDatabaseHas('financial_transactions', [
            'linked_sale_id' => $sale->id,
            'type' => 'collection',
        ]);
    }

    public function test_sale_deletion_restores_stock_and_audits_the_lifecycle(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);
        $customer = $this->customer($company);

        $this->purchase($product, $supplier, 'SIM-DEL-PUR', 100, 100, 10000);
        $sale = $this->sale($product, $customer, 'SIM-DEL-SALE', 20, 150, 1000, $admin);
        $this->assertSame(80.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));

        app(RecordLifecycleService::class)->delete($sale, 'wrong customer', $admin);

        $this->assertNotNull(Sale::withTrashed()->find($sale->id)->deleted_at);
        $this->assertSame(100.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
        $this->assertDatabaseHas('audit_logs', [
            'event' => 'Sale.deleted',
            'auditable_id' => $sale->id,
        ]);
    }

    public function test_purchase_deletion_after_partial_sale_is_blocked_without_side_effects(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);
        $customer = $this->customer($company);

        $purchase = $this->purchase($product, $supplier, 'SIM-DEL2-PUR', 100, 100, 10000);
        $sale = $this->sale($product, $customer, 'SIM-DEL2-SALE', 40, 150, 6000, $admin);
        $this->assertSame(60.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
        $supplierBalance = (float) $supplier->fresh()->current_balance;
        $movementCount = InventoryTransaction::where('product_id', $product->id)->count();

        $this->expectException(\InvalidArgumentException::class);
        try {
            app(RecordLifecycleService::class)->delete($purchase, 'wrong purchase', $admin);
        } finally {
            $this->assertSame(60.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
            $this->assertSame(100.0, (float) $sale->fresh()->items->first()->cost_price);
            $this->assertSame($supplierBalance, (float) $supplier->fresh()->current_balance);
            $this->assertSame($movementCount, InventoryTransaction::where('product_id', $product->id)->count());
            $this->assertNull(PurchaseBill::withTrashed()->find($purchase->id)->deleted_at);
            $this->assertDatabaseMissing('audit_logs', [
                'event' => 'PurchaseBill.deleted',
                'auditable_id' => $purchase->id,
            ]);
        }
    }

    public function test_unused_purchase_can_be_deleted_and_duplicate_delete_is_rejected(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);

        $purchase = $this->purchase($product, $supplier, 'SIM-UNUSED-PUR', 10, 100, 400);
        app(RecordLifecycleService::class)->delete($purchase, 'duplicate entry', $admin);

        $this->assertSame(0.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
        $this->assertNotNull(PurchaseBill::withTrashed()->find($purchase->id)->deleted_at);
        $this->assertDatabaseHas('audit_logs', [
            'event' => 'PurchaseBill.deleted',
            'auditable_id' => $purchase->id,
        ]);

        $this->expectException(\InvalidArgumentException::class);
        app(RecordLifecycleService::class)->delete(PurchaseBill::withTrashed()->findOrFail($purchase->id), 'again', $admin);
    }

    public function test_purchase_deletion_is_blocked_after_full_consumption_and_later_purchases(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);
        $customer = $this->customer($company);

        $first = $this->purchase($product, $supplier, 'SIM-FULL-PUR', 10, 100, 1000);
        $this->sale($product, $customer, 'SIM-FULL-SALE', 10, 150, 1500, $admin);
        $this->assertSame(0.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));

        try {
            app(RecordLifecycleService::class)->delete($first, 'fully consumed', $admin);
            $this->fail('Fully consumed purchase deletion should be blocked.');
        } catch (\InvalidArgumentException) {
            $this->assertNull(PurchaseBill::withTrashed()->find($first->id)->deleted_at);
        }

        $this->purchase($product, $supplier, 'SIM-LATER-PUR', 10, 120, 1200);
        try {
            app(RecordLifecycleService::class)->delete($first, 'later purchase must not erase dependencies', $admin);
            $this->fail('Purchase with later movements should be blocked.');
        } catch (\InvalidArgumentException) {
            $this->assertNull(PurchaseBill::withTrashed()->find($first->id)->deleted_at);
        }
    }

    public function test_purchase_deletion_is_blocked_by_an_active_supplier_return(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);
        $purchase = $this->purchase($product, $supplier, 'SIM-RETURN-PUR', 10, 100, 1000);

        ReturnModel::create([
            'company_id' => $company->id,
            'return_number' => 'SIM-PRET-1',
            'type' => 'PURCHASE',
            'reference_type' => 'purchase_bill',
            'reference_id' => $purchase->id,
            'contact_id' => $supplier->id,
            'return_date' => now()->format('Y-m-d'),
            'status' => 'completed',
            'subtotal' => 100,
            'grand_total' => 100,
        ]);

        $this->expectException(\InvalidArgumentException::class);
        try {
            app(RecordLifecycleService::class)->delete($purchase, 'has return', $admin);
        } finally {
            $this->assertNull(PurchaseBill::withTrashed()->find($purchase->id)->deleted_at);
        }
    }

    public function test_purchase_detail_exposes_the_deletion_blocker(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);
        $customer = $this->customer($company);

        $purchase = $this->purchase($product, $supplier, 'SIM-UI-PUR', 10, 100, 1000);
        $this->sale($product, $customer, 'SIM-UI-SALE', 5, 150, 750, $admin);

        $this->actingInCompany($admin, $company)
            ->get("/purchases/{$purchase->id}")
            ->assertOk()
            ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
                ->component('purchases/PurchaseDetail')
                ->where('lifecycle.can_delete', false)
                ->has('lifecycle.delete_blocker'));
    }

    public function test_cross_company_purchase_cannot_be_opened_for_deletion(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);
        $purchase = $this->purchase($product, $supplier, 'SIM-CROSS-PUR', 5, 100, 500);

        $otherOrganization = $this->organization('SIM-OTHER');
        $otherCompany = $this->company($otherOrganization, 'SIM-OTHER-1');
        $this->member($admin, $otherCompany, CompanyRole::Admin);
        app(CompanyContext::class)->set($otherCompany, collect([$otherCompany]), CompanyRole::Admin);

        $this->expectException(\Illuminate\Database\Eloquent\ModelNotFoundException::class);
        PurchaseBill::findOrFail($purchase->id);
    }

    public function test_purchase_deletion_rolls_back_when_inventory_reversal_fails(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);
        $purchase = $this->purchase($product, $supplier, 'SIM-ROLLBACK-PUR', 10, 100, 400);
        $supplierBalance = (float) $supplier->fresh()->current_balance;

        $this->mock(InventoryService::class, function ($mock) {
            $mock->shouldReceive('recordAdjustment')
                ->once()
                ->andThrow(new \RuntimeException('forced inventory failure'));
        });

        try {
            app(RecordLifecycleService::class)->delete($purchase, 'forced failure', $admin);
            $this->fail('Deletion should have failed.');
        } catch (\RuntimeException) {
            $this->assertSame(10.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
            $this->assertSame($supplierBalance, (float) $supplier->fresh()->current_balance);
            $this->assertNull(PurchaseBill::withTrashed()->find($purchase->id)->deleted_at);
        }
    }

    public function test_reversal_reference_cannot_bypass_negative_stock_guard(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);

        $this->expectException(\InvalidArgumentException::class);
        app(InventoryService::class)->recordAdjustment(
            productId: $product->id,
            quantity: -1,
            reference: 'REV-SPECIAL-BYPASS',
        );
    }

    public function test_wh025_archived_product_is_rejected_for_new_purchases_and_production(): void
    {
        [$organization, $company] = $this->warehouse();
        $product = $this->product($organization, $company);
        $supplier = $this->supplier($company);
        $product->forceFill(['archived_at' => now()])->save();

        $purchaseRejected = false;
        try {
            $this->purchase($product, $supplier, 'SIM-PUR-ARCHIVED', 1, 100, 0);
        } catch (\Throwable) {
            $purchaseRejected = true;
        }

        $productionRejected = false;
        try {
            app(ProductionService::class)->create($product->id, 1, 100, 0, 0, 0);
        } catch (\Throwable) {
            $productionRejected = true;
        }

        $this->assertTrue($purchaseRejected);
        $this->assertTrue($productionRejected);
        $this->assertSame(0, InventoryTransaction::where('product_id', $product->id)->count());
    }

    public function test_wh030_production_reversal_after_sale_is_blocked(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        $customer = $this->customer($company);

        $entry = app(ProductionService::class)->create($product->id, 10, 1000, 0, 0, 0);
        $this->sale($product, $customer, 'SIM-SALE-4', 3, 150, 450, $admin);

        $blocked = false;
        try {
            app(ProductionService::class)->reverse($entry->id, 'after sale');
        } catch (\Throwable) {
            $blocked = true;
        }

        $this->assertTrue($blocked);
        $this->assertSame('posted', $entry->fresh()->status);
        $this->assertSame(7.0, (float) CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->value('stock_quantity'));
    }
}
