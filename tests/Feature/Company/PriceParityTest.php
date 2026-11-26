<?php

namespace Tests\Feature\Company;

use App\Models\Company;
use App\Models\Product;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;

/**
 * Company price overrides are folded into the owning product's selling unit
 * price before the override table is retired.
 */
class PriceParityTest extends CompanyTestCase
{
    private function fixture(Company $company, float $override, string $sku = 'PARITY-1'): array
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Parity Product',
            'sku' => $sku,
            'base_unit_id' => 'piece',
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        $unit = SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);

        DB::table('company_selling_unit_prices')->insert([
            'company_id' => $company->id,
            'selling_unit_id' => $unit->id,
            'price' => $override,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return [$product, $unit];
    }

    public function test_apply_overrides_then_verify_passes(): void
    {
        $organization = $this->organization('PAR');
        $company = $this->company($organization, 'PARCO');

        [, $unit] = $this->fixture($company, 175);

        // Before applying, parity fails.
        $this->artisan('inventory:verify-prices')->assertFailed();

        $this->artisan('inventory:apply-price-overrides')->assertSuccessful();

        $this->assertEquals(175.0, (float) $unit->fresh()->sale_price);
        $this->artisan('inventory:verify-prices')->assertSuccessful();
    }

    public function test_an_override_for_a_non_owning_company_is_reported(): void
    {
        $organization = $this->organization('PAR2');
        $owner = $this->company($organization, 'PAR2A');
        $other = $this->company($organization, 'PAR2B');

        [$product, $unit] = $this->fixture($owner, 175);

        // Point the product at another company, so the override no longer matches.
        $product->forceFill(['company_id' => $other->id])->save();

        $this->artisan('inventory:verify-prices')->assertFailed();
        $this->artisan('inventory:apply-price-overrides')->assertFailed();
    }

    public function test_dry_run_does_not_change_prices(): void
    {
        $organization = $this->organization('PAR3');
        $company = $this->company($organization, 'PAR3CO');

        [, $unit] = $this->fixture($company, 250);

        $this->artisan('inventory:apply-price-overrides', ['--dry-run' => true])->assertSuccessful();

        $this->assertEquals(100.0, (float) $unit->fresh()->sale_price);
    }
}
