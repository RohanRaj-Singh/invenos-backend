<?php

namespace Tests\Feature\Organization;

use App\Domains\Organization\Enums\OrganizationRole;
use App\Domains\Organization\Services\OrganizationAuditService;
use App\Models\Organization;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class OrganizationAdministrationTest extends CompanyTestCase
{
    public function test_organization_admin_can_view_the_organization_overview(): void
    {
        $admin = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);
        $this->company($organization, 'LHR');

        $this->actingAs($admin)
            ->get('/organization')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Organization/Overview')
                ->where('organization.id', $organization->id)
                ->where('organization.code', 'ORG-A')
                ->where('companies_count', 1)
                ->where('members_count', 1));
    }

    public function test_organization_admin_can_update_profile_and_preferences(): void
    {
        $admin = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);

        $this->actingAs($admin)
            ->put('/organization', [
                'name' => 'Northstar Group',
                'legal_name' => 'Northstar Group (Private) Limited',
                'email' => 'admin@northstar.test',
                'phone' => '+92 300 1234567',
                'address' => 'Lahore',
                'website' => 'https://northstar.test',
                'status' => 'active',
                'settings' => [
                    'currency' => 'USD',
                    'timezone' => 'UTC',
                    'date_format' => 'DD/MM/YYYY',
                ],
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $organization->refresh();

        $this->assertSame('Northstar Group', $organization->name);
        $this->assertSame('Northstar Group (Private) Limited', $organization->legal_name);
        $this->assertSame('USD', $organization->settings['currency']);
        $this->assertSame('UTC', $organization->settings['timezone']);
        $this->assertSame('DD/MM/YYYY', $organization->settings['date_format']);
        $this->assertDatabaseHas('audit_logs', [
            'organization_id' => $organization->id,
            'user_id' => $admin->id,
            'event' => 'organization.updated',
        ]);
    }

    public function test_organization_cannot_suspend_its_only_administrable_organization(): void
    {
        $admin = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);

        $this->actingAs($admin)
            ->put('/organization', [
                'name' => $organization->name,
                'status' => 'suspended',
            ])
            ->assertSessionHasErrors('status');

        $this->assertSame('active', $organization->fresh()->status);
    }

    public function test_organization_admin_can_suspend_when_another_admin_organization_exists(): void
    {
        $admin = $this->user('salesman');
        $current = $this->organization('ORG-A');
        $other = $this->organization('ORG-B');
        $this->organizationAdmin($admin, $current);
        $this->organizationAdmin($admin, $other);

        $this->actingAs($admin)
            ->withSession(['active_organization_id' => $current->id])
            ->put('/organization', [
                'name' => $current->name,
                'status' => 'suspended',
            ])
            ->assertRedirect(route('organization.select'))
            ->assertSessionMissing('active_organization_id');

        $this->assertSame('suspended', $current->fresh()->status);
    }

    public function test_organization_member_cannot_access_organization_overview(): void
    {
        $member = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $member->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Member->value,
        ]);

        $this->actingAs($member)
            ->get('/organization')
            ->assertForbidden();
    }

    public function test_organization_member_is_denied_every_organization_administration_route(): void
    {
        $member = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $member->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Member->value,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $routes = [
            ['get', '/organization'],
            ['put', '/organization'],
            ['get', '/organization/audit'],
            ['get', '/organization/members'],
            ['post', '/organization/owner'],
            ['get', '/organization/invitations'],
            ['post', '/organization/invitations'],
            ['get', '/organization/companies'],
            ['post', '/organization/companies'],
        ];

        foreach ($routes as [$method, $uri]) {
            $this->actingAs($member)->{$method}($uri)->assertForbidden();
        }
    }

    public function test_organization_audit_is_scoped_to_the_active_organization(): void
    {
        $admin = $this->user('salesman');
        $first = $this->organization('ORG-A');
        $second = $this->organization('ORG-B');
        $this->organizationAdmin($admin, $first);
        $this->organizationAdmin($admin, $second);

        $audit = app(OrganizationAuditService::class);
        $audit->log($admin, $first, 'organization.updated', 'First organization event');
        $audit->log($admin, $second, 'organization.updated', 'Second organization event');

        $this->actingAs($admin)
            ->withSession(['active_organization_id' => $first->id])
            ->get('/organization/audit')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Organization/AuditLog')
                ->has('logs', 1)
                ->where('logs.0.description', 'First organization event')
                ->where('meta.total', 1));
    }

    public function test_suspended_organization_is_not_accessible(): void
    {
        $admin = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);
        $organization->update(['status' => 'suspended']);

        $this->actingAs($admin)
            ->get('/organization')
            ->assertRedirect(route('organization.select'));
    }
}
