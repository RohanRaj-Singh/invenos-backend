<?php

namespace Tests\Feature\Warehouse;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Settings\Services\CompanySettingService;
use App\Models\CompanyProductStock;
use App\Models\InventoryTransaction;
use App\Models\Product;
use App\Models\SellingUnit;
use Tests\Feature\Company\CompanyTestCase;

class PositiveAdjustmentValuationTest extends CompanyTestCase
{
    private function warehouse(): array
    {
        $organization = $this->organization('POSADJ');
        $company = $this->company($organization, 'POSADJ1');
        $company->update(['business_type' => 'warehouse']);
        $admin = $this->user('salesman');
        $this->member($admin, $company, CompanyRole::Admin);
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        return [$organization, $company, $admin];
    }

    private function product($organization, $company, string $sku = 'POSADJ-P1'): Product
    {
        $product = Product::create([
            'organization_id' => $organization->id,
            'company_id' => $company->id,
            'name' => 'Valuation Product',
            'sku' => $sku,
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'track_inventory' => true,
            'status' => 'out-of-stock',
        ]);
        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 150,
            'is_default' => true,
        ]);
        CompanyProductStock::query()->updateOrCreate(
            ['company_id' => $company->id, 'product_id' => $product->id],
            ['stock_quantity' => 100, 'uncosted_qty' => 0, 'average_cost' => 100, 'status' => 'in-stock'],
        );

        return $product;
    }

    private function adjust($admin, $company, Product $product, array $overrides = [])
    {
        return $this->actingInCompany($admin, $company)->post('/warehouse/adjustments', array_merge([
            'product_id' => $product->id,
            'reason' => 'physical_count',
            'direction' => 'add',
            'quantity' => 10,
        ], $overrides));
    }

    public function test_default_average_policy_values_added_quantity_at_current_average(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);

        $this->adjust($admin, $company, $product)->assertRedirect();

        $stock = CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->firstOrFail();
        $this->assertSame(110.0, (float) $stock->stock_quantity);
        $this->assertSame(100.0, (float) $stock->average_cost);
        $this->assertSame(0.0, (float) $stock->uncosted_qty);
        $this->assertSame(100.0, (float) InventoryTransaction::where('product_id', $product->id)->latest('id')->value('unit_cost'));
    }

    public function test_operator_cost_policy_recalculates_weighted_average(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        app(CompanySettingService::class)->update($company, [
            'accounting' => ['positive_adjustment_valuation' => 'enter_cost'],
        ]);

        $this->adjust($admin, $company, $product, ['unit_cost' => 125])->assertRedirect();

        $stock = CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->firstOrFail();
        $this->assertSame(110.0, (float) $stock->stock_quantity);
        $this->assertEqualsWithDelta(102.272727, (float) $stock->average_cost, 0.000001);
        $this->assertSame(125.0, (float) InventoryTransaction::where('product_id', $product->id)->latest('id')->value('unit_cost'));
    }

    public function test_uncosted_policy_increases_quantity_without_fabricating_value(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        app(CompanySettingService::class)->update($company, [
            'accounting' => ['positive_adjustment_valuation' => 'uncosted'],
        ]);

        $this->adjust($admin, $company, $product)->assertRedirect();

        $stock = CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->firstOrFail();
        $this->assertSame(110.0, (float) $stock->stock_quantity);
        $this->assertSame(100.0, (float) $stock->average_cost);
        $this->assertSame(10.0, (float) $stock->uncosted_qty);
    }

    public function test_enter_cost_policy_requires_cost_and_duplicate_does_not_double_value(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        app(CompanySettingService::class)->update($company, [
            'accounting' => ['positive_adjustment_valuation' => 'enter_cost'],
        ]);

        $this->adjust($admin, $company, $product)->assertSessionHasErrors('unit_cost');

        $payload = ['unit_cost' => 125, 'idempotency_key' => 'posadj-duplicate'];
        $this->adjust($admin, $company, $product, $payload)->assertRedirect();
        $this->adjust($admin, $company, $product, $payload)->assertRedirect();

        $stock = CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->firstOrFail();
        $this->assertSame(110.0, (float) $stock->stock_quantity);
        $this->assertEqualsWithDelta(102.272727, (float) $stock->average_cost, 0.000001);
        $this->assertSame(1, InventoryTransaction::where('product_id', $product->id)->where('type', 'adjustment')->count());
    }

    public function test_negative_adjustment_is_unaffected_by_positive_policy(): void
    {
        [$organization, $company, $admin] = $this->warehouse();
        $product = $this->product($organization, $company);
        app(CompanySettingService::class)->update($company, [
            'accounting' => ['positive_adjustment_valuation' => 'enter_cost'],
        ]);

        $this->adjust($admin, $company, $product, [
            'reason' => 'other',
            'direction' => 'remove',
            'quantity' => 10,
        ])->assertRedirect();

        $stock = CompanyProductStock::forCompany($company->id)->where('product_id', $product->id)->firstOrFail();
        $this->assertSame(90.0, (float) $stock->stock_quantity);
        $this->assertSame(100.0, (float) $stock->average_cost);
    }
}
