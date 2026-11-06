<?php

namespace Tests\Feature\Foundation;

use App\Models\Company;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class MembershipTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        DB::table('company_user')->delete();
        DB::table('organization_user')->delete();
        DB::table('companies')->delete();
        DB::table('organizations')->delete();
    }

    private function user(): User
    {
        $suffix = uniqid();

        return User::create([
            'name' => 'Test User',
            'username' => "user-{$suffix}",
            'email' => "user-{$suffix}@example.com",
            'password' => 'password',
            'role' => 'salesman',
            'active' => true,
        ]);
    }

    private function organization(string $code): Organization
    {
        return Organization::create(['name' => "Organization {$code}", 'code' => $code]);
    }

    private function company(Organization $organization, string $code): Company
    {
        return $organization->companies()->create([
            'name' => "Company {$code}",
            'code' => $code,
        ]);
    }

    public function test_a_user_can_belong_to_multiple_companies(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $first = $this->company($organization, 'LHR');
        $second = $this->company($organization, 'NKN');

        $user->companies()->attach([$first->id, $second->id]);

        $this->assertCount(2, $user->fresh()->companies);
        $this->assertTrue($user->companies->contains($first));
        $this->assertTrue($user->companies->contains($second));
    }

    public function test_a_user_can_belong_to_multiple_organizations(): void
    {
        $user = $this->user();
        $first = $this->organization('ORG-A');
        $second = $this->organization('ORG-B');

        $user->organizations()->attach([$first->id, $second->id]);

        $this->assertCount(2, $user->fresh()->organizations);
        $this->assertTrue($user->organizations->contains($first));
        $this->assertTrue($user->organizations->contains($second));
    }

    public function test_duplicate_company_membership_is_prevented(): void
    {
        $user = $this->user();
        $company = $this->company($this->organization('ORG-A'), 'LHR');

        $user->companies()->attach($company->id);

        $this->expectException(QueryException::class);
        $user->companies()->attach($company->id);
    }

    public function test_duplicate_organization_membership_is_prevented(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');

        $user->organizations()->attach($organization->id);

        $this->expectException(QueryException::class);
        $user->organizations()->attach($organization->id);
    }

    public function test_organization_and_company_memberships_are_independent(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $company = $this->company($organization, 'LHR');

        $user->organizations()->attach($organization->id);

        $this->assertCount(1, $user->fresh()->organizations);
        $this->assertCount(0, $user->fresh()->companies);

        $user->companies()->attach($company->id);

        $this->assertCount(1, $user->fresh()->organizations);
        $this->assertCount(1, $user->fresh()->companies);
    }
}
