<?php

namespace Tests\Feature\Foundation;

use App\Models\Company;
use App\Models\Organization;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CompanyTest extends TestCase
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

    private function organization(string $code): Organization
    {
        return Organization::create(['name' => "Organization {$code}", 'code' => $code]);
    }

    public function test_a_company_belongs_to_an_organization(): void
    {
        $organization = $this->organization('ORG-A');

        $company = $organization->companies()->create([
            'name' => 'Lahore Retail',
            'code' => 'LHR',
        ]);

        $this->assertTrue($company->organization->is($organization));
        $this->assertDatabaseHas('companies', [
            'id' => $company->id,
            'organization_id' => $organization->id,
        ]);
    }

    public function test_company_code_is_unique_within_an_organization(): void
    {
        $organization = $this->organization('ORG-A');
        $organization->companies()->create(['name' => 'First', 'code' => 'MAIN']);

        $this->expectException(QueryException::class);
        $organization->companies()->create(['name' => 'Second', 'code' => 'MAIN']);
    }

    public function test_the_same_company_code_may_be_used_by_different_organizations(): void
    {
        $this->organization('ORG-A')->companies()->create(['name' => 'Company A', 'code' => 'MAIN']);
        $this->organization('ORG-B')->companies()->create(['name' => 'Company B', 'code' => 'MAIN']);

        $this->assertSame(2, Company::where('code', 'MAIN')->count());
    }

    public function test_company_names_may_repeat_across_organizations(): void
    {
        $this->organization('ORG-A')->companies()->create(['name' => 'Lahore Retail', 'code' => 'LHR']);
        $this->organization('ORG-B')->companies()->create(['name' => 'Lahore Retail', 'code' => 'LHR']);

        $this->assertSame(2, Company::where('name', 'Lahore Retail')->count());
    }

    public function test_company_status_and_the_active_scope_work(): void
    {
        $organization = $this->organization('ORG-A');
        $organization->companies()->create(['name' => 'Active', 'code' => 'ACT']);
        $organization->companies()->create(['name' => 'Inactive', 'code' => 'INA', 'status' => 'inactive']);

        $this->assertSame(1, Company::active()->count());
    }

    public function test_legal_name_is_optional(): void
    {
        $organization = $this->organization('ORG-A');

        $withoutLegalName = $organization->companies()->create(['name' => 'No Legal Name', 'code' => 'NON']);
        $withLegalName = $organization->companies()->create([
            'name' => 'With Legal Name',
            'code' => 'WTH',
            'legal_name' => 'With Legal Name (Private) Limited',
        ]);

        $this->assertNull($withoutLegalName->legal_name);
        $this->assertSame('With Legal Name (Private) Limited', $withLegalName->legal_name);
    }

    public function test_companies_support_soft_deletes(): void
    {
        $company = $this->organization('ORG-A')->companies()->create([
            'name' => 'Temporary',
            'code' => 'TMP',
        ]);

        $company->delete();

        $this->assertSoftDeleted($company);
        $this->assertNull(Company::find($company->id));
    }
}
