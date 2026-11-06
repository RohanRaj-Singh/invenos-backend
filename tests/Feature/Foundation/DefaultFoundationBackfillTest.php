<?php

namespace Tests\Feature\Foundation;

use App\Models\Company;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DefaultFoundationBackfillTest extends TestCase
{
    use RefreshDatabase;

    private function backfill(): object
    {
        return require database_path('migrations/2026_11_02_000005_backfill_default_organization_and_company.php');
    }

    private function user(): User
    {
        $suffix = uniqid();

        return User::create([
            'name' => 'Existing User',
            'username' => "existing-{$suffix}",
            'email' => "existing-{$suffix}@example.com",
            'password' => 'password',
            'role' => 'admin',
            'active' => true,
        ]);
    }

    public function test_migrations_create_the_default_organization_and_company(): void
    {
        $this->assertDatabaseHas('organizations', [
            'code' => 'DEFAULT',
            'status' => 'active',
        ]);

        $this->assertDatabaseHas('companies', [
            'code' => 'MAIN',
            'status' => 'active',
        ]);
    }

    public function test_backfill_is_idempotent(): void
    {
        $migration = $this->backfill();

        $migration->up();
        $migration->up();

        $this->assertSame(1, Organization::where('code', 'DEFAULT')->count());
        $this->assertSame(1, Company::where('code', 'MAIN')->count());
    }

    public function test_backfill_attaches_existing_users_to_the_default_foundation(): void
    {
        $user = $this->user();

        $this->backfill()->up();

        $organizationId = Organization::where('code', 'DEFAULT')->value('id');
        $companyId = Company::where('code', 'MAIN')->value('id');

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organizationId,
            'user_id' => $user->id,
        ]);

        $this->assertDatabaseHas('company_user', [
            'company_id' => $companyId,
            'user_id' => $user->id,
        ]);
    }

    public function test_backfill_down_removes_the_unused_default_foundation(): void
    {
        $this->backfill()->down();

        $this->assertDatabaseMissing('organizations', ['code' => 'DEFAULT']);
        $this->assertDatabaseMissing('companies', ['code' => 'MAIN']);
    }
}
