<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_screen_can_be_rendered(): void
    {
        User::factory()->create();

        $response = $this->get('/login');

        $response->assertStatus(200);
    }

    public function test_users_can_authenticate_using_the_login_screen(): void
    {
        $user = User::factory()->create();

        $response = $this->post('/login', [
            'login' => $user->email,
            'password' => 'password',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('workspace.index', absolute: false));
    }

    public function test_users_can_not_authenticate_with_invalid_password(): void
    {
        $user = User::factory()->create();

        $this->post('/login', [
            'login' => $user->email,
            'password' => 'wrong-password',
        ]);

        $this->assertGuest();
    }

    public function test_users_can_logout(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/logout');

        $this->assertGuest();
        $response->assertRedirect('/');
    }

    public function test_login_failures_are_generic_for_known_and_unknown_accounts(): void
    {
        $user = User::factory()->create();

        $this->post('/login', ['login' => $user->email, 'password' => 'wrong-password'])
            ->assertSessionHasErrors(['login' => trans('auth.failed')]);

        $this->post('/login', ['login' => 'nobody@example.com', 'password' => 'wrong-password'])
            ->assertSessionHasErrors(['login' => trans('auth.failed')]);
    }

    public function test_repeated_login_failures_are_throttled(): void
    {
        $user = User::factory()->create();

        for ($i = 0; $i < 5; $i++) {
            $this->post('/login', ['login' => $user->email, 'password' => 'wrong-password']);
        }

        $response = $this->post('/login', ['login' => $user->email, 'password' => 'wrong-password']);

        $response->assertSessionHasErrors('login');
        $this->assertTrue(RateLimiter::tooManyAttempts(Str::lower(trim($user->email)).'|127.0.0.1', 5));
        $this->assertGuest();
    }

    public function test_an_inactive_user_cannot_authenticate(): void
    {
        $user = User::factory()->create(['active' => false]);

        $this->post('/login', ['login' => $user->email, 'password' => 'password'])
            ->assertSessionHasErrors('login');

        $this->assertGuest();
    }

    public function test_session_id_is_regenerated_after_login(): void
    {
        $user = User::factory()->create();

        $this->get('/login');
        $before = session()->getId();

        $this->post('/login', ['login' => $user->email, 'password' => 'password']);

        $this->assertNotSame($before, session()->getId());
    }
    public function test_user_factory_produces_a_valid_user(): void
    {
        $user = User::factory()->create();

        $this->assertNotEmpty($user->username);
        $this->assertSame('salesman', $user->role);
        $this->assertTrue($user->active);
    }

    public function test_successful_login_updates_last_login(): void
    {
        $user = User::factory()->create();

        $this->post('/login', [
            'login' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('workspace.index', absolute: false));

        $this->assertNotNull($user->fresh()->last_login);
    }

    public function test_soft_deleted_user_cannot_authenticate(): void
    {
        $user = User::factory()->create();
        $user->delete();

        $this->post('/login', [
            'login' => $user->email,
            'password' => 'password',
        ])->assertSessionHasErrors('login');

        $this->assertGuest();
    }
}
