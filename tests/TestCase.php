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
