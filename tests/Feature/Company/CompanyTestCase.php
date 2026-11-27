<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Company;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

abstract class CompanyTestCase extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();

        DB::table('company_user')->delete();
        DB::table('organization_user')->delete();
        DB::table('companies')->delete();
        DB::table('organizations')->delete();

        app(\App\Domains\Company\CompanyContext::class)->clear();
    }

    protected function user(string $role = 'admin', bool $active = true): User
    {
        $suffix = uniqid();

        $user = User::create([
            'name' => 'Company Test User',
            'username' => "company-{$suffix}",
            'email' => "company-{$suffix}@example.com",
            'password' => 'password',
            'role' => $role,
            'active' => $active,
        ]);

        // Platform administration is backed by platform_admins, not users.role.
        if ($role === 'admin') {
            \App\Models\PlatformAdmin::create(['user_id' => $user->id, 'is_primary' => false]);
        }

        return $user;
    }

    protected function organization(string $code = 'ORG', string $status = 'active'): Organization
    {
        return Organization::create([
            'name' => "Organization {$code}",
            'code' => $code,
            'status' => $status,
        ]);
    }

    protected function company(Organization $organization, string $code = 'MAIN', string $status = 'active'): Company
    {
        return $organization->companies()->create([
            'name' => "Company {$code}",
            'code' => $code,
            'status' => $status,
        ]);
    }

    protected function member(
        User $user,
        Company $company,
        CompanyRole $role = CompanyRole::Cashier,
        bool $withOrganization = true,
        OrganizationRole $organizationRole = OrganizationRole::Member,
    ): void {
        if ($withOrganization && ! $user->organizations()->whereKey($company->organization_id)->exists()) {
            $user->organizations()->attach($company->organization_id, [
                'role' => $organizationRole->value,
                'status' => 'active',
                'joined_at' => now(),
            ]);
        }

        $user->companies()->syncWithoutDetaching([
            $company->id => ['role' => $role->value],
        ]);
    }

    protected function organizationAdmin(User $user, Organization $organization): void
    {
        if ($user->organizations()->whereKey($organization->id)->exists()) {
            $user->organizations()->updateExistingPivot($organization->id, [
                'role' => OrganizationRole::Admin->value,
                'status' => 'active',
                'joined_at' => now(),
            ]);

            return;
        }

        $user->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Admin->value,
            'status' => 'active',
            'joined_at' => now(),
        ]);
    }

    protected function organizationOwner(User $user, Organization $organization): void
    {
        if ($user->organizations()->whereKey($organization->id)->exists()) {
            $user->organizations()->updateExistingPivot($organization->id, [
                'role' => OrganizationRole::Owner->value,
                'status' => 'active',
                'joined_at' => now(),
            ]);

            return;
        }

        $user->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Owner->value,
            'status' => 'active',
            'joined_at' => now(),
        ]);
    }

    protected function actingInCompany(User $user, Company $company): static
    {
        return $this->actingAs($user)->withSession(['active_company_id' => $company->id]);
    }

    /** Assign an existing product to a company (products are company-owned). */
    protected function adopt(Company $company, \App\Models\Product $product, bool $active = true): void
    {
        $product->forceFill([
            'company_id' => $company->id,
            'organization_id' => $company->organization_id,
        ])->save();
    }
}
