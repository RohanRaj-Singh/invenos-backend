<?php

namespace Tests;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Models\Company;
use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Schema;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        try {
            if (! Schema::hasTable('companies')) {
                return;
            }

            $company = Company::query()->where('code', 'MAIN')->first()
                ?? Company::query()->orderBy('id')->first();

            if ($company !== null) {
                app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);
            }
        } catch (\Throwable) {
            // Tests that do not use the database do not need a company context.
        }
    }

    /**
     * Laravel's AuthenticateSession stores a password hash per session. A test
     * that impersonates a second user in the same session would otherwise be
     * logged out by the first user's hash; clear it when identity changes.
     */
    public function actingAs(\Illuminate\Contracts\Auth\Authenticatable $user, $guard = null)
    {
        // Clear only the previous identity, not the rest of the session:
        // AuthenticateSession keeps a password hash and the guard keeps a login
        // key, and a test may still need active_company_id or flash data.
        $guard ??= config('auth.defaults.guard', 'web');

        if ($this->app->bound('session')) {
            $this->startSession();
            $guardInstance = $this->app['auth']->guard($guard);
            $keys = ['password_hash_'.$guard];

            if (method_exists($guardInstance, 'getName')) {
                $keys[] = $guardInstance->getName();
            }

            $this->app['session']->forget($keys);
        }

        return parent::actingAs($user, $guard);
    }

    protected function attachToDefaultCompany(User $user): void
    {
        $company = Company::query()->where('code', 'MAIN')->first();

        if ($company === null) {
            return;
        }

        $user->organizations()->syncWithoutDetaching([$company->organization_id]);
        $user->companies()->syncWithoutDetaching([
            $company->id => [
                'role' => $user->role === 'admin'
                    ? CompanyRole::Admin->value
                    : CompanyRole::Cashier->value,
            ],
        ]);

        // Platform administration is backed by platform_admins, not users.role.
        if ($user->role === 'admin') {
            \App\Models\PlatformAdmin::firstOrCreate(['user_id' => $user->id], ['is_primary' => false]);
        }
    }
}
