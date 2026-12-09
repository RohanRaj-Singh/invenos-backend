<?php

namespace Tests\Feature\Auth;

use Illuminate\Support\Facades\Hash;
use Tests\Feature\Company\CompanyTestCase;

class AccountSecurityTest extends CompanyTestCase
{
    public function test_profile_page_renders(): void
    {
        $user = $this->user('salesman');

        $this->actingAs($user)
            ->get('/profile')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Profile/Edit'));
    }

    public function test_user_can_change_their_own_password(): void
    {
        $user = $this->user('salesman');

        $this->actingAs($user)
            ->put('/password', [
                'current_password' => 'password',
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
            ])
            ->assertRedirect();

        $this->assertTrue(Hash::check('newpassword123', $user->fresh()->password));
    }

    public function test_wrong_current_password_is_rejected(): void
    {
        $user = $this->user('salesman');

        $this->actingAs($user)
            ->put('/password', [
                'current_password' => 'wrong-password',
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
            ])
            ->assertSessionHasErrors('current_password');

        $this->assertTrue(Hash::check('password', $user->fresh()->password));
    }

    public function test_profile_update_cannot_change_role_or_active(): void
    {
        $user = $this->user('salesman');

        $this->actingAs($user)
            ->patch('/profile', [
                'name' => 'Renamed User',
                'email' => 'renamed@example.com',
                'current_password' => 'password',
                'role' => 'admin',
                'active' => false,
            ])
            ->assertRedirect();

        $fresh = $user->fresh();
        $this->assertSame('Renamed User', $fresh->name);
        $this->assertSame('salesman', $fresh->role);
        $this->assertTrue((bool) $fresh->active);
    }
    public function test_changing_email_requires_the_current_password(): void
    {
        $user = $this->user('salesman');

        $this->actingAs($user)
            ->patch('/profile', ['name' => 'Same Name', 'email' => 'new@example.com'])
            ->assertSessionHasErrors('current_password');

        $this->assertNotSame('new@example.com', $user->fresh()->email);
    }

    public function test_email_can_change_with_the_current_password(): void
    {
        $user = $this->user('salesman');

        $this->actingAs($user)
            ->patch('/profile', [
                'name' => 'Same Name',
                'email' => 'new@example.com',
                'current_password' => 'password',
            ])
            ->assertRedirect();

        $this->assertSame('new@example.com', $user->fresh()->email);
    }

    public function test_a_changed_password_hash_invalidates_an_existing_session(): void
    {
        $user = $this->user('salesman');

        $this->actingAs($user)->get('/profile')->assertOk();

        $user->forceFill(['password' => Hash::make('changed-password')])->save();

        // No second actingAs: the existing session must be the thing rejected.
        $this->get('/profile')->assertRedirect('/login');
        $this->assertGuest();
    }

    public function test_deactivated_user_is_logged_out_of_an_existing_session(): void
    {
        $user = $this->user('salesman');
        $user->forceFill(['active' => false])->save();

        $this->actingAs($user)->get('/profile')->assertRedirect('/login');
        $this->assertGuest();
    }}
