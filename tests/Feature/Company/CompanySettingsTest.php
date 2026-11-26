<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Settings\Services\CompanySettingService;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Inertia\Testing\AssertableInertia as Assert;

class CompanySettingsTest extends CompanyTestCase
{
    public function test_company_admin_can_open_company_settings(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, CompanyRole::Admin);

        $this->actingInCompany($user, $company)
            ->get('/company/settings')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Company/Settings')
                ->where('company.id', $company->id));
    }

    public function test_company_settings_requires_an_active_company(): void
    {
        $user = $this->user('salesman');

        $this->actingAs($user)
            ->get('/company/settings')
            ->assertRedirect(route('company.no-company'));
    }

    public function test_company_admin_can_update_company_settings(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, CompanyRole::Admin);

        $this->actingInCompany($user, $company)
            ->put('/company/settings', [
                'business' => [
                    'business_name' => 'Lahore Shop',
                    'currency' => 'USD',
                ],
                'receipt' => [
                    'sale_title' => 'Sales Receipt',
                ],
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $settings = app(CompanySettingService::class)->get($company);

        $this->assertSame('Lahore Shop', $settings['business']['business_name']);
        $this->assertSame('USD', $settings['business']['currency']);
        $this->assertSame('Sales Receipt', $settings['receipt']['sale_title']);

        $this->assertSame(
            'Invenos',
            app(\App\Domains\Settings\Services\SettingService::class)->get()['business']['business_name'],
        );
    }

    public function test_company_admin_can_update_operational_settings(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, CompanyRole::Admin);

        $this->actingInCompany($user, $company)
            ->put('/company/settings', [
                'pos' => [
                    'default_payment_method' => 'card',
                    'enable_hold_sales' => false,
                ],
                'inventory' => [
                    'allow_negative_stock' => true,
                ],
                'sales' => [
                    'invoice_prefix' => 'SALE-',
                ],
                'purchases' => [
                    'purchase_prefix' => 'BUY-',
                ],
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $settings = app(CompanySettingService::class)->get($company);

        $this->assertSame('card', $settings['pos']['default_payment_method']);
        $this->assertFalse($settings['pos']['enable_hold_sales']);
        $this->assertTrue($settings['inventory']['allow_negative_stock']);
        $this->assertSame('SALE-', $settings['sales']['invoice_prefix']);
        $this->assertSame('BUY-', $settings['purchases']['purchase_prefix']);
    }

    public function test_create_pages_receive_company_operational_settings(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, CompanyRole::Admin);

        app(CompanySettingService::class)->update($company, [
            'pos' => ['default_payment_method' => 'card'],
            'purchases' => ['purchase_prefix' => 'BUY-'],
        ]);

        $this->actingInCompany($user, $company)
            ->get('/sales/pos')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('companySettings.pos.default_payment_method', 'card'));

        $this->actingInCompany($user, $company)
            ->get('/purchases/new')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('companySettings.purchases.purchase_prefix', 'BUY-'));
    }

    public function test_sale_invoice_number_uses_company_prefix(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, CompanyRole::Admin);

        app(CompanySettingService::class)->update($company, [
            'sales' => ['invoice_prefix' => 'SALE-'],
        ]);

        $product = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Prefix Product',
            'sku' => 'PREFIX-1',
            'base_unit_id' => 'piece',
            'stock_quantity' => 10,
            'track_inventory' => true,
        ]);
        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 10,
            'is_default' => true,
        ]);

        $this->adopt($company, $product);

        $this->actingInCompany($user, $company)
            ->post('/sales', [
                'date' => '2026-11-02',
                'items' => [[
                    'product_id' => $product->id,
                    'quantity' => 1,
                    'packaging_quantity' => 1,
                    'unit_price' => 10,
                    'total' => 10,
                ]],
                'amount_paid' => 10,
                'payment_method' => 'cash',
                'payment_status' => 'paid',
            ])
            ->assertRedirect();

        $this->assertStringStartsWith('SALE-', Sale::latest('id')->firstOrFail()->invoice_number);
    }

    public function test_company_settings_are_isolated_per_company(): void
    {
        $organization = $this->organization('ORG-A');
        $first = $this->company($organization, 'LHR');
        $second = $this->company($organization, 'NKN');
        $admin = $this->user('salesman');
        $this->member($admin, $first, CompanyRole::Admin);

        $this->actingInCompany($admin, $first)
            ->put('/company/settings', [
                'business' => ['business_name' => 'First Company'],
            ])
            ->assertRedirect();

        $service = app(CompanySettingService::class);

        $this->assertSame('First Company', $service->get($first)['business']['business_name']);
        $this->assertSame('Invenos', $service->get($second)['business']['business_name']);
    }

    public function test_company_print_uses_company_settings(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company, CompanyRole::Admin);

        $this->actingInCompany($user, $company)
            ->put('/company/settings', [
                'business' => ['business_name' => 'Print Shop'],
            ])
            ->assertRedirect();

        $this->actingInCompany($user, $company)
            ->get('/reports/stock/print')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('reports/StockPrint')
                ->where('settings.business.business_name', 'Print Shop'));
    }

    public function test_manager_and_cashier_cannot_open_company_settings(): void
    {
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');

        $manager = $this->user('salesman');
        $this->member($manager, $company, CompanyRole::Manager);

        $this->actingInCompany($manager, $company)
            ->get('/company/settings')
            ->assertForbidden();

        $cashier = $this->user('salesman');
        $this->member($cashier, $company, CompanyRole::Cashier);

        $this->actingInCompany($cashier, $company)
            ->get('/company/settings')
            ->assertForbidden();
    }

    public function test_company_member_cannot_open_platform_settings(): void
    {
        $user = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');
        $this->member($user, $company);

        $this->actingInCompany($user, $company)
            ->get('/settings')
            ->assertForbidden();
    }
}
