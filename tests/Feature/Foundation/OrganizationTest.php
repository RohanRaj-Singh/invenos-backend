<?php

namespace Tests\Feature\Foundation;

use App\Models\Organization;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class OrganizationTest extends TestCase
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

    public function test_an_organization_can_be_created(): void
    {
        $organization = Organization::create([
            'name' => 'Singh Garments Group',
            'code' => 'SGG',
        ]);

        $this->assertDatabaseHas('organizations', [
            'id' => $organization->id,
            'name' => 'Singh Garments Group',
            'code' => 'SGG',
            'status' => 'active',
        ]);
    }

    public function test_an_organization_can_own_multiple_companies(): void
    {
        $organization = Organization::create([
            'name' => 'Singh Garments Group',
            'code' => 'SGG',
        ]);

        $organization->companies()->createMany([
            ['name' => 'Lahore Retail', 'code' => 'LHR'],
            ['name' => 'Nankana Retail', 'code' => 'NKN'],
            ['name' => 'Wholesale Operations', 'code' => 'WHL'],
        ]);

        $this->assertCount(3, $organization->fresh()->companies);
        $this->assertDatabaseHas('companies', [
            'organization_id' => $organization->id,
            'code' => 'LHR',
        ]);
    }

    public function test_organization_codes_are_unique(): void
    {
        Organization::create(['name' => 'One', 'code' => 'SAME']);

        $this->expectException(QueryException::class);
        Organization::create(['name' => 'Two', 'code' => 'SAME']);
    }

    public function test_the_active_scope_filters_inactive_organizations(): void
    {
        Organization::create(['name' => 'Active', 'code' => 'ACT']);
        Organization::create(['name' => 'Inactive', 'code' => 'INA', 'status' => 'inactive']);

        $this->assertSame(1, Organization::active()->count());
    }

    public function test_organizations_support_soft_deletes(): void
    {
        $organization = Organization::create(['name' => 'Temporary', 'code' => 'TMP']);

        $organization->delete();

        $this->assertSoftDeleted($organization);
        $this->assertNull(Organization::find($organization->id));
    }
}
