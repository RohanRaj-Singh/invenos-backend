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
                'role' => 'admin',
                'active' => false,
            ])
            ->assertRedirect();

        $fresh = $user->fresh();
        $this->assertSame('Renamed User', $fresh->name);
        $this->assertSame('salesman', $fresh->role);
        $this->assertTrue((bool) $fresh->active);
    }
}
