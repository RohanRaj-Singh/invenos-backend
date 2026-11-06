<?php

namespace Tests\Feature\Platform;

use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Organization;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class PlatformOrganizationTest extends CompanyTestCase
{
    public function test_platform_admin_can_view_platform_organizations_without_a_company(): void
    {
        $admin = $this->user('admin');
        $organization = $this->organization('ORG-A');

        $this->actingAs($admin)
            ->get('/platform/organizations')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Platform/Organizations')
                ->has('organizations', 1)
                ->where('organizations.0.id', $organization->id));
    }

    public function test_platform_admin_can_provision_an_organization_and_becomes_its_admin(): void
    {
        $admin = $this->user('admin');

        $this->actingAs($admin)
            ->post('/platform/organizations', [
                'name' => 'Northstar Group',
                'code' => 'NORTH',
                'legal_name' => 'Northstar Group (Private) Limited',
                'email' => 'admin@northstar.test',
                'phone' => '+92 300 1234567',
                'address' => 'Lahore',
                'website' => 'https://northstar.test',
            ])
            ->assertRedirect(route('organization.index'))
            ->assertSessionHas('active_organization_id');

        $organization = Organization::query()->where('code', 'NORTH')->firstOrFail();

        $this->assertSame('Northstar Group', $organization->name);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $admin->id,
            'role' => OrganizationRole::Owner->value,
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'organization_id' => $organization->id,
            'user_id' => $admin->id,
            'event' => 'organization.created',
        ]);
    }

    public function test_non_platform_admin_cannot_access_platform_provisioning(): void
    {
        $user = $this->user('salesman');

        $this->actingAs($user)
            ->get('/platform/organizations')
            ->assertForbidden();

        $this->actingAs($user)
            ->post('/platform/organizations', [
                'name' => 'Blocked',
                'code' => 'BLOCKED',
            ])
            ->assertForbidden();

        $this->assertDatabaseMissing('organizations', ['code' => 'BLOCKED']);
    }

    public function test_organization_admin_without_platform_role_cannot_access_platform_provisioning(): void
    {
        $organizationAdmin = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($organizationAdmin, $organization);

        $this->actingAs($organizationAdmin)
            ->get('/platform/organizations')
            ->assertForbidden();
    }

    public function test_organization_code_must_be_unique(): void
    {
        $admin = $this->user('admin');
        $this->organization('ORG-A');

        $this->actingAs($admin)
            ->post('/platform/organizations', [
                'name' => 'Duplicate',
                'code' => 'ORG-A',
            ])
            ->assertSessionHasErrors('code');
    }
}
