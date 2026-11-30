<?php

namespace Tests\Feature\Dashboard;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use App\Models\Product;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class DashboardRedesignTest extends CompanyTestCase
{
    private function productFor($company, string $name = 'Dash Product'): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => $name,
            'sku' => 'DASH-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 10,
            'low_stock_threshold' => 20,
            'track_inventory' => true,
            'allow_negative_stock' => true,
            'average_cost' => 500,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);

        DB::table('company_product_stock')->insert([
            'company_id' => $company->id,
            'product_id' => $product->id,
            'stock_quantity' => 10,
            'average_cost' => 500,
            'status' => 'low-stock',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $product;
    }

    private function sale($company, $user, Product $product): void
    {
        $this->actingInCompany($user, $company)->post('/sales', [
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 1,
                'packaging_quantity' => 1,
                'packaging_name' => 'Piece',
                'unit_price' => 100,
                'total' => 100,
            ]],
            'amount_paid' => 100,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'source' => 'pos',
        ]);
    }

    public function test_dashboard_returns_the_new_prop_set(): void
    {
        $organization = $this->organization('DSH');
        $company = $this->company($organization, 'DSHCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard/Dashboard')
                ->has('period')
                ->has('metrics')
                ->has('trend')
                ->has('lowStock')
                ->where('canViewFinancial', true));
    }

    public function test_date_preset_changes_the_trend_window(): void
    {
        $organization = $this->organization('DSH2');
        $company = $this->company($organization, 'DSH2CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $seven = $this->actingInCompany($admin, $company)->get('/?preset=last7');
        $thirty = $this->actingInCompany($admin, $company)->get('/?preset=last30');

        $sevenCount = count($seven->viewData('page')['props']['trend']);
        $thirtyCount = count($thirty->viewData('page')['props']['trend']);

        $this->assertSame(7, $sevenCount);
        $this->assertSame(30, $thirtyCount);
    }

    public function test_recent_sales_appear_on_the_dashboard(): void
    {
        $organization = $this->organization('DSH3');
        $company = $this->company($organization, 'DSH3CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $product = $this->productFor($company);

        $this->sale($company, $admin, $product);

        $this->actingInCompany($admin, $company)
            ->get('/')
            ->assertInertia(fn (Assert $page) => $page
                ->has('metrics.recent_sales', 1)
                ->has('metrics.recent_sales.0.invoice_number'));
    }

    public function test_low_stock_rows_expose_a_unit_name(): void
    {
        $organization = $this->organization('DSH4');
        $company = $this->company($organization, 'DSH4CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $this->productFor($company);

        $response = $this->actingInCompany($admin, $company)->get('/');
        $lowStock = $response->viewData('page')['props']['lowStock'];

        $this->assertNotEmpty($lowStock);
        $this->assertArrayHasKey('base_unit_name', $lowStock[0]);
    }

    public function test_financial_props_are_withheld_without_the_permission(): void
    {
        $organization = $this->organization('DSH5');
        $company = $this->company($organization, 'DSH5CO');

        // A salesman reaches the dashboard but lacks reports.view_financial.
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);

        $this->actingInCompany($salesman, $company)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('canViewFinancial', false)
                ->where('inventory', null)
                ->where('receivables', null));
    }

    public function test_empty_dataset_does_not_error(): void
    {
        $organization = $this->organization('DSH6');
        $company = $this->company($organization, 'DSH6CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('metrics.recent_sales', 0)
                ->has('lowStock', 0));
    }

    public function test_dashboard_only_shows_the_active_company_data(): void
    {
        $organization = $this->organization('DSH7');
        $companyA = $this->company($organization, 'DSH7A');
        $companyB = $this->company($organization, 'DSH7B');
        $admin = $this->user();
        $this->member($admin, $companyA, CompanyRole::Admin);
        $this->member($admin, $companyB, CompanyRole::Admin);

        $productA = $this->productFor($companyA, 'Only A');
        $this->sale($companyA, $admin, $productA);

        // Company B has no sales at all.
        $this->actingInCompany($admin, $companyB)
            ->get('/')
            ->assertInertia(fn (Assert $page) => $page
                ->has('metrics.recent_sales', 0));
    }

    public function test_warehouse_dashboard_returns_its_own_props(): void
    {
        $organization = $this->organization('DSH8');
        // /warehouse is capability-gated on warehouse.core, which the retail
        // profile does not include, so the company must be a warehouse.
        $company = $this->company($organization, 'DSH8CO');
        $company->forceFill(['business_type' => 'warehouse'])->save();

        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $this->productFor($company);

        $this->actingInCompany($admin, $company)
            ->get('/warehouse')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('warehouse/Dashboard')
                ->has('summary')
                ->has('movementTrend')
                ->has('by_category'));
    }

    public function test_retail_company_cannot_reach_the_warehouse_shell(): void
    {
        $organization = $this->organization('DSH9');
        $company = $this->company($organization, 'DSH9CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        // Capability middleware answers 404, not 403, by design.
        $this->actingInCompany($admin, $company)->get('/warehouse')->assertNotFound();
    }
}
