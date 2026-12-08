<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Company\Services\CompanyResolver;
use App\Domains\Organization\Services\OrganizationResolver;
use Illuminate\Support\Facades\DB;

class RequestContextMemoizationTest extends CompanyTestCase
{
    private function companyUser(): array
    {
        $organization = $this->organization('MEMO');
        $company = $this->company($organization, 'MEMOCO');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);

        return [$organization, $company, $user];
    }

    private function matchingQueries(string $needle): int
    {
        return collect(DB::getQueryLog())
            ->filter(fn (array $query) => str_contains($query['query'], $needle))
            ->count();
    }

    public function test_company_membership_and_role_are_resolved_once(): void
    {
        [, $company, $user] = $this->companyUser();
        $resolver = app(CompanyResolver::class);

        DB::flushQueryLog();
        DB::enableQueryLog();

        $resolver->membershipFor($user, $company);
        $resolver->membershipFor($user, $company);
        $resolver->roleFor($user, $company);

        $this->assertSame(1, $this->matchingQueries('company_user'));

        $resolver->flushMemo();
        $resolver->membershipFor($user, $company);

        $this->assertSame(2, $this->matchingQueries('company_user'));
    }

    public function test_accessible_companies_are_resolved_once(): void
    {
        [, , $user] = $this->companyUser();
        $resolver = app(CompanyResolver::class);

        DB::flushQueryLog();
        DB::enableQueryLog();

        $resolver->accessibleCompanies($user);
        $resolver->accessibleCompanies($user);

        $this->assertSame(1, $this->matchingQueries('from `companies`'));
    }

    public function test_organization_role_is_resolved_once(): void
    {
        [$organization, , $user] = $this->companyUser();
        $resolver = app(OrganizationResolver::class);

        DB::flushQueryLog();
        DB::enableQueryLog();

        $resolver->roleFor($user, $organization);
        $resolver->roleFor($user, $organization);

        $this->assertSame(1, $this->matchingQueries('organization_user'));
    }
}
