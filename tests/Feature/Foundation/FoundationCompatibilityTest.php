<?php

namespace Tests\Feature\Foundation;

use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * M1 must not change existing Core behaviour. These are smoke tests over the
 * routes that were already working before the organization/company foundation.
 */
class FoundationCompatibilityTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $role = 'admin'): User
    {
        $suffix = uniqid();

        $user = User::create([
            'name' => 'Compatibility User',
            'username' => "compat-{$suffix}",
            'email' => "compat-{$suffix}@example.com",
            'password' => 'password',
            'role' => $role,
            'active' => true,
        ]);

        $this->attachToDefaultCompany($user);

        return $user;
    }

    public function test_the_login_page_still_renders(): void
    {
        $this->user('salesman');

        $this->get('/login')->assertOk();
    }

    public function test_existing_login_still_works(): void
    {
        $user = $this->user('salesman');

        // A single-company operational user goes straight into the ERP.
        $this->post('/login', [
            'login' => $user->username,
            'password' => 'password',
        ])->assertRedirect(route('dashboard'));

        $this->assertAuthenticatedAs($user);
    }

    public function test_platform_admin_logs_into_the_global_workspace(): void
    {
        $admin = $this->user('admin');

        $this->post('/login', [
            'login' => $admin->username,
            'password' => 'password',
        ])->assertRedirect(route('workspace.index'));
    }

    public function test_the_dashboard_still_works(): void
    {
        $this->actingAs($this->user())
            ->get('/')
            ->assertOk();
    }

    public function test_the_pos_still_works(): void
    {
        $this->actingAs($this->user())
            ->get('/sales/pos')
            ->assertOk();
    }

    public function test_the_sales_and_purchase_lists_still_work(): void
    {
        $user = $this->user();

        $this->actingAs($user)->get('/sales')->assertOk();
        $this->actingAs($user)->get('/purchases')->assertOk();
    }

    public function test_inventory_and_product_pages_still_work(): void
    {
        $user = $this->user();
        $product = Product::create([
            'name' => 'Foundation Test Product',
            'sku' => 'FND-'.uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 10,
        ]);

        $this->actingAs($user)->get('/inventory')->assertOk();
        $this->actingAs($user)->get("/inventory/product/{$product->id}")->assertOk();
    }

    public function test_reports_still_work(): void
    {
        $user = $this->user();

        $this->actingAs($user)->get('/reports')->assertOk();
        $this->actingAs($user)->get('/reports/sales')->assertOk();
        $this->actingAs($user)->get('/reports/stock')->assertOk();
    }

    public function test_contacts_and_settings_still_work(): void
    {
        $user = $this->user();

        $this->actingAs($user)->get('/contacts')->assertOk();
        $this->actingAs($user)->get('/settings')->assertOk();
    }
}
