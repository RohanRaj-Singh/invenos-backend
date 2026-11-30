<?php

namespace Tests\Feature\Authorization;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SellingUnit;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

class SensitiveDataVisibilityTest extends CompanyTestCase
{
    private function product($company, string $sku = 'COST-1'): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'company_id' => $company->id,
            'name' => 'Cost Product',
            'sku' => $sku,
            'base_unit_id' => 'piece',
            'stock_quantity' => 10,
            'last_purchase_cost' => 40,
            'default_purchase_cost' => 40,
            'track_inventory' => true,
        ]);

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);

        $this->adopt($company, $product);

        return $product;
    }

    private function props($response): array
    {
        $page = $response->viewData('page');

        return is_array($page) ? ($page['props'] ?? []) : [];
    }

    public function test_salesman_inventory_response_excludes_product_cost_fields(): void
    {
        $organization = $this->organization('VIS1');
        $company = $this->company($organization, 'VIS1A');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);
        $this->product($company);

        $response = $this->actingInCompany($salesman, $company)->get('/inventory')->assertOk();
        $props = $this->props($response);

        $this->assertArrayNotHasKey('default_purchase_cost', $props['products'][0]);
        $this->assertArrayNotHasKey('last_purchase_cost', $props['products'][0]);
        $this->assertArrayNotHasKey('average_cost', $props['products'][0]);
    }

    public function test_admin_inventory_response_keeps_cost_fields(): void
    {
        $organization = $this->organization('VIS2');
        $company = $this->company($organization, 'VIS2A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $this->product($company);

        $response = $this->actingInCompany($admin, $company)->get('/inventory')->assertOk();
        $props = $this->props($response);

        $this->assertArrayHasKey('default_purchase_cost', $props['products'][0]);
    }

    public function test_salesman_product_detail_excludes_costs_and_other_sales(): void
    {
        $organization = $this->organization('VIS3');
        $company = $this->company($organization, 'VIS3A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);
        $other = $this->user('salesman');
        $this->member($other, $company, CompanyRole::Salesman);

        $product = $this->product($company, 'VIS3-P');

        $sale = Sale::create([
            'company_id' => $company->id,
            'salesman_id' => $other->id,
            'cashier_id' => $other->id,
            'invoice_number' => 'VIS3-1',
            'date' => now()->format('Y-m-d'),
            'subtotal' => 100,
            'grand_total' => 100,
            'amount_paid' => 100,
            'outstanding_balance' => 0,
            'payment_status' => 'paid',
            'created_by' => $other->username,
        ]);

        SaleItem::create([
            'sale_id' => $sale->id,
            'product_id' => $product->id,
            'product_name' => $product->name,
            'packaging_quantity' => 1,
            'base_unit_quantity' => 1,
            'base_quantity' => 1,
            'unit_price' => 100,
            'cost_price' => 40,
            'total' => 100,
        ]);

        $response = $this->actingInCompany($salesman, $company)
            ->get("/inventory/product/{$product->id}")
            ->assertOk();
        $props = $this->props($response);

        $this->assertArrayNotHasKey('default_purchase_cost', $props['product']);
        $this->assertArrayNotHasKey('average_cost', $props['product']);
        $this->assertSame([], $props['purchases']);
        $this->assertSame([], $props['sales']);
    }

    public function test_salesman_sale_detail_excludes_item_cost_price(): void
    {
        $organization = $this->organization('VIS4');
        $company = $this->company($organization, 'VIS4A');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);
        $product = $this->product($company, 'VIS4-P');

        $sale = Sale::create([
            'company_id' => $company->id,
            'salesman_id' => $salesman->id,
            'cashier_id' => $salesman->id,
            'invoice_number' => 'VIS4-1',
            'date' => now()->format('Y-m-d'),
            'subtotal' => 100,
            'grand_total' => 100,
            'amount_paid' => 100,
            'outstanding_balance' => 0,
            'payment_status' => 'paid',
            'created_by' => $salesman->username,
        ]);

        SaleItem::create([
            'sale_id' => $sale->id,
            'product_id' => $product->id,
            'product_name' => 'Item',
            'packaging_quantity' => 1,
            'base_unit_quantity' => 1,
            'base_quantity' => 1,
            'unit_price' => 100,
            'cost_price' => 40,
            'total' => 100,
        ]);

        $response = $this->actingInCompany($salesman, $company)
            ->get("/sales/{$sale->id}")
            ->assertOk();
        $props = $this->props($response);

        $this->assertArrayNotHasKey('cost_price', $props['sale']['items'][0]);
    }

    public function test_salesman_contacts_exclude_balances_and_ledger(): void
    {
        $organization = $this->organization('VIS5');
        $company = $this->company($organization, 'VIS5A');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);

        $contact = Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Balance Customer',
            'phone' => '0300-0000000',
            'opening_balance' => 100,
            'current_balance' => 500,
            'balance_type' => 'receivable',
        ]);

        $list = $this->props($this->actingInCompany($salesman, $company)->get('/contacts')->assertOk());
        $detail = $this->props($this->actingInCompany($salesman, $company)->get("/contacts/{$contact->id}")->assertOk());

        $this->assertArrayNotHasKey('current_balance', $list['contacts'][0]);
        $this->assertArrayNotHasKey('current_balance', $detail['contact']);
        $this->assertSame([], $detail['transactions']);
    }

    public function test_salesman_dashboard_excludes_company_financials(): void
    {
        $organization = $this->organization('VIS6');
        $company = $this->company($organization, 'VIS6A');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);

        Sale::create([
            'company_id' => $company->id,
            'salesman_id' => $salesman->id,
            'invoice_number' => 'VIS6-1',
            'date' => now()->format('Y-m-d'),
            'subtotal' => 300,
            'grand_total' => 300,
            'amount_paid' => 300,
            'outstanding_balance' => 0,
            'payment_status' => 'paid',
            'created_by' => $salesman->username,
        ]);

        $props = $this->props($this->actingInCompany($salesman, $company)->get('/')->assertOk());

        $this->assertFalse($props['canViewFinancial']);
        // The dashboard was redesigned: financial detail is withheld as a whole
        // rather than shipped as separate `financial` / `profit` props.
        $this->assertNull($props['inventory']);
        $this->assertNull($props['receivables']);
        $this->assertSame([], $props['paymentMix']);
        $this->assertSame(300.0, (float) $props['metrics']['today_sales']);
        $this->assertSame(0.0, (float) $props['metrics']['today_purchases']);
        $this->assertSame(0.0, (float) $props['metrics']['today_expenses']);
    }

    public function test_reports_view_without_financial_permission_is_not_enough(): void
    {
        $organization = $this->organization('VIS7');
        $company = $this->company($organization, 'VIS7A');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);
        $this->override($salesman, $company, ['reports.view' => true]);

        $this->actingInCompany($salesman, $company)->get('/reports/pnl')->assertForbidden();
        $this->actingInCompany($salesman, $company)->get('/reports/stock')->assertForbidden();
        $this->actingInCompany($salesman, $company)->get('/reports/sales')->assertOk();
    }

    public function test_product_export_requires_cost_permission(): void
    {
        $organization = $this->organization('VIS8');
        $company = $this->company($organization, 'VIS8A');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);
        $this->override($salesman, $company, ['products.edit' => true]);
        $this->product($company, 'VIS8-P');

        $this->actingInCompany($salesman, $company)->get('/inventory/export.csv')->assertForbidden();
    }

    public function test_capability_manager_cannot_edit_self_or_grant_beyond_own_permissions(): void
    {
        $organization = $this->organization('VIS9');
        $company = $this->company($organization, 'VIS9A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $delegated = $this->user('salesman');
        $this->member($delegated, $company, CompanyRole::Salesman);
        $target = $this->user('salesman');
        $this->member($target, $company, CompanyRole::Salesman);

        $this->actingInCompany($admin, $company)
            ->put("/company/employees/{$admin->id}/capabilities", ['overrides' => ['products.view_cost' => true]])
            ->assertForbidden();

        $this->override($delegated, $company, ['employees.manage' => true]);

        $this->actingInCompany($delegated, $company)
            ->put("/company/employees/{$target->id}/capabilities", ['overrides' => ['settings.manage' => true]])
            ->assertSessionHasErrors('overrides');
    }

    public function test_role_change_clears_previous_capability_overrides(): void
    {
        $organization = $this->organization('VIS10');
        $company = $this->company($organization, 'VIS10A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $employee = $this->user('salesman');
        $this->member($employee, $company, CompanyRole::Salesman);
        $this->override($employee, $company, ['products.edit' => true]);

        $this->actingInCompany($admin, $company)
            ->put("/company/employees/{$employee->id}", ['role' => 'admin'])
            ->assertRedirect();

        $membership = DB::table('company_user')
            ->where('company_id', $company->id)
            ->where('user_id', $employee->id)
            ->first();

        $this->assertNull($membership->permission_overrides);
        $this->assertNull($membership->max_discount_pct);
    }

    public function test_empty_effective_permissions_do_not_fall_back_to_role_defaults(): void
    {
        $organization = $this->organization('VIS11');
        $company = $this->company($organization, 'VIS11A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $context = app(CompanyContext::class);
        $context->set($company, collect([$company]), CompanyRole::Admin);
        $context->setEffectivePermissions([]);

        $this->assertFalse($context->can('products', 'view'));
        $this->assertSame(false, $context->permissions()['products']['view']);
    }

    private function override(User $user, $company, array $overrides): void
    {
        DB::table('company_user')
            ->where('company_id', $company->id)
            ->where('user_id', $user->id)
            ->update(['permission_overrides' => json_encode($overrides)]);
    }
}
