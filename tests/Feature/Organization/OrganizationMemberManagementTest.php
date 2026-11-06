<?php

namespace Tests\Feature\Organization;

use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class OrganizationMemberManagementTest extends CompanyTestCase
{
    private function addMember(
        User $user,
        Organization $organization,
        OrganizationRole $role = OrganizationRole::Member,
        string $status = 'active',
    ): void {
        $user->organizations()->attach($organization->id, [
            'role' => $role->value,
            'status' => $status,
            'joined_at' => now(),
        ]);
    }

    public function test_owner_can_view_members_and_company_access(): void
    {
        $owner = $this->user('salesman');
        $owner->update(['name' => 'A Owner']);
        $organization = $this->organization('ORG-A');
        $this->organizationOwner($owner, $organization);

        $member = $this->user('salesman');
        $member->update(['name' => 'B Member']);
        $this->addMember($member, $organization);
        $company = $this->company($organization, 'LHR');
        $this->member($member, $company, \App\Domains\Company\Enums\CompanyRole::Cashier);

        $this->actingAs($owner)
            ->get('/organization/members')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Organization/Members')
                ->where('organization.id', $organization->id)
                ->where('currentUserId', $owner->id)
                ->where('canTransferOwner', true)
                ->has('members', 2)
                ->where('members.1.companies.0.name', $company->name)
                ->has('roles', 3)
                ->has('statuses', 3));
    }

    public function test_owner_can_promote_a_member_to_admin(): void
    {
        $owner = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationOwner($owner, $organization);

        $member = $this->user('salesman');
        $this->addMember($member, $organization);

        $this->actingAs($owner)
            ->put("/organization/members/{$member->id}", ['role' => 'admin'])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $member->id,
            'role' => 'admin',
            'status' => 'active',
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'organization_id' => $organization->id,
            'event' => 'organization.member_updated',
        ]);
    }

    public function test_admin_cannot_assign_ownership(): void
    {
        $admin = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);

        $member = $this->user('salesman');
        $this->addMember($member, $organization);

        $this->actingAs($admin)
            ->put("/organization/members/{$member->id}", ['role' => 'owner'])
            ->assertForbidden();
    }

    public function test_owner_can_transfer_ownership(): void
    {
        $owner = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationOwner($owner, $organization);

        $target = $this->user('salesman');
        $this->addMember($target, $organization, OrganizationRole::Admin);

        $this->actingAs($owner)
            ->post('/organization/owner', ['user_id' => $target->id])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $owner->id,
            'role' => 'admin',
        ]);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $target->id,
            'role' => 'owner',
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'organization_id' => $organization->id,
            'event' => 'organization.owner_transferred',
        ]);
    }

    public function test_admin_cannot_transfer_ownership(): void
    {
        $admin = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);

        $target = $this->user('salesman');
        $this->addMember($target, $organization);

        $this->actingAs($admin)
            ->post('/organization/owner', ['user_id' => $target->id])
            ->assertForbidden();
    }

    public function test_owner_cannot_change_their_own_membership(): void
    {
        $owner = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationOwner($owner, $organization);

        $this->actingAs($owner)
            ->put("/organization/members/{$owner->id}", ['status' => 'suspended'])
            ->assertSessionHasErrors('member');

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $owner->id,
            'role' => 'owner',
            'status' => 'active',
        ]);
    }

    public function test_suspended_member_loses_organization_and_company_access(): void
    {
        $owner = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationOwner($owner, $organization);

        $member = $this->user('salesman');
        $this->addMember($member, $organization);
        $company = $this->company($organization, 'LHR');
        $this->member($member, $company, \App\Domains\Company\Enums\CompanyRole::Cashier);

        $this->actingAs($owner)
            ->put("/organization/members/{$member->id}", ['status' => 'suspended'])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->actingAs($member)
            ->get('/organization')
            ->assertRedirect(route('organization.select'));

        $this->actingAs($member)
            ->get('/')
            ->assertRedirect(route('company.no-company'));
    }

    public function test_revoked_member_loses_company_access(): void
    {
        $owner = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationOwner($owner, $organization);

        $member = $this->user('salesman');
        $this->addMember($member, $organization);
        $company = $this->company($organization, 'LHR');
        $this->member($member, $company, \App\Domains\Company\Enums\CompanyRole::Cashier);

        $this->actingAs($owner)
            ->put("/organization/members/{$member->id}", ['status' => 'revoked'])
            ->assertRedirect();

        $this->actingAs($member)
            ->get('/')
            ->assertRedirect(route('company.no-company'));
    }

    public function test_organization_member_cannot_manage_members(): void
    {
        $member = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->addMember($member, $organization);

        $this->actingAs($member)
            ->get('/organization/members')
            ->assertForbidden();
    }

    public function test_suspended_organization_member_cannot_be_assigned_to_a_company(): void
    {
        $admin = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationAdmin($admin, $organization);
        $company = $this->company($organization, 'LHR');
        $this->member($admin, $company, \App\Domains\Company\Enums\CompanyRole::Admin);

        $suspended = $this->user('salesman');
        $this->addMember($suspended, $organization, OrganizationRole::Member, 'suspended');

        $this->actingAs($admin)
            ->post("/organization/companies/{$company->id}/members", [
                'members' => [
                    ['user_id' => $admin->id, 'role' => 'admin'],
                    ['user_id' => $suspended->id, 'role' => 'cashier'],
                ],
            ])
            ->assertSessionHasErrors('members');
    }
}
