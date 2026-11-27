<?php

namespace Tests\Feature\Platform;

use App\Models\PlatformAdmin;
use Tests\Feature\Company\CompanyTestCase;

class PlatformAdminTest extends CompanyTestCase
{
    public function test_primary_super_admin_cannot_be_removed(): void
    {
        $primary = $this->user('admin');
        PlatformAdmin::query()->where('user_id', $primary->id)->update(['is_primary' => true]);
        $row = PlatformAdmin::query()->where('user_id', $primary->id)->firstOrFail();

        $this->actingAs($primary)
            ->delete("/platform/admins/{$row->id}")
            ->assertSessionHasErrors('admin');

        $this->assertDatabaseHas('platform_admins', ['id' => $row->id]);
    }

    public function test_additional_super_admin_can_be_added_and_removed(): void
    {
        $primary = $this->user('admin');
        PlatformAdmin::query()->where('user_id', $primary->id)->update(['is_primary' => true]);

        $candidate = $this->user('salesman');

        $this->actingAs($primary)
            ->post('/platform/admins', ['user_id' => $candidate->id])
            ->assertRedirect();

        $this->assertDatabaseHas('platform_admins', ['user_id' => $candidate->id, 'is_primary' => false]);

        $row = PlatformAdmin::query()->where('user_id', $candidate->id)->firstOrFail();

        $this->actingAs($primary)
            ->delete("/platform/admins/{$row->id}")
            ->assertRedirect();

        $this->assertDatabaseMissing('platform_admins', ['id' => $row->id]);
    }

    public function test_non_platform_users_cannot_manage_admins(): void
    {
        $user = $this->user('salesman');

        $this->actingAs($user)->get('/platform/admins')->assertForbidden();
    }

    public function test_ensure_primary_admin_command_is_idempotent(): void
    {
        $user = $this->user('salesman');

        $this->artisan('platform:ensure-primary-admin', ['--user' => $user->id])->assertSuccessful();
        $this->artisan('platform:ensure-primary-admin', ['--user' => $user->id])->assertSuccessful();

        $this->assertSame(1, PlatformAdmin::query()->where('is_primary', true)->count());
        $this->assertDatabaseHas('platform_admins', ['user_id' => $user->id, 'is_primary' => true]);
    }
}
