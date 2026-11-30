<?php

namespace Tests\Feature\Auth;

use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SetupTest extends TestCase
{
    use RefreshDatabase;

    public function test_setup_screen_is_available_only_before_the_first_user(): void
    {
        $this->get('/setup')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Auth/Setup'));

        $this->get('/login')->assertRedirect(route('setup'));
    }

    public function test_setup_creates_the_first_owner_and_business(): void
    {
        $this->post('/setup', [
            'business_name' => 'Fresh Business',
            'business_code' => 'FRESH',
            'name' => 'Fresh Owner',
            'email' => 'owner@example.com',
            'username' => 'owner',
            'password' => 'StrongPass!2026',
            'password_confirmation' => 'StrongPass!2026',
        ])->assertRedirect(route('workspace.index'))
            ->assertSessionHas('success');

        $user = User::where('email', 'owner@example.com')->firstOrFail();
        $organization = Organization::where('code', 'FRESH')->firstOrFail();

        $this->assertAuthenticatedAs($user);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $user->id,
            'role' => OrganizationRole::Owner->value,
            'status' => 'active',
        ]);
        $this->assertDatabaseHas('platform_admins', [
            'user_id' => $user->id,
            'is_primary' => true,
        ]);
        $this->assertSame($organization->id, session('active_organization_id'));

        $this->get('/setup')->assertRedirect(route('login'));
    }

    public function test_setup_is_closed_after_an_account_exists(): void
    {
        User::create([
            'name' => 'Existing',
            'username' => 'existing',
            'email' => 'existing@example.com',
            'password' => 'password',
            'role' => 'salesman',
            'active' => true,
        ]);

        $this->get('/login')->assertOk();
        $this->post('/setup', [
            'business_name' => 'Blocked Business',
            'business_code' => 'BLOCKED',
            'name' => 'Blocked',
            'email' => 'blocked@example.com',
            'username' => 'blocked',
            'password' => 'StrongPass!2026',
            'password_confirmation' => 'StrongPass!2026',
        ])->assertNotFound();
    }
}
