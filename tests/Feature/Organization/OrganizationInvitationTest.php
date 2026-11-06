<?php

namespace Tests\Feature\Organization;

use App\Domains\Organization\Enums\OrganizationRole;
use App\Domains\Organization\Services\OrganizationInvitationService;
use App\Mail\OrganizationInvitationMail;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class OrganizationInvitationTest extends CompanyTestCase
{
    private function ownerAndOrganization(): array
    {
        $owner = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $this->organizationOwner($owner, $organization);

        return [$owner, $organization];
    }

    public function test_owner_can_create_an_invitation_with_company_access(): void
    {
        Mail::fake();
        [$owner, $organization] = $this->ownerAndOrganization();
        $company = $this->company($organization, 'LHR');

        $this->actingAs($owner)
            ->post('/organization/invitations', [
                'email' => 'new@example.com',
                'role' => 'member',
                'company_id' => $company->id,
                'company_role' => 'cashier',
            ])
            ->assertRedirect()
            ->assertSessionHas('success')
            ->assertSessionHas('invitation_url');

        $invitation = Invitation::query()->where('email', 'new@example.com')->firstOrFail();

        $this->assertSame($organization->id, $invitation->organization_id);
        $this->assertSame($company->id, $invitation->company_id);
        $this->assertNotNull($invitation->token_hash);
        $this->assertNotNull($invitation->sent_at);
        $this->assertDatabaseHas('audit_logs', [
            'organization_id' => $organization->id,
            'event' => 'organization.invitation_created',
        ]);
        Mail::assertSent(OrganizationInvitationMail::class);
    }

    public function test_invitation_token_is_hashed_and_not_stored_in_plain_text(): void
    {
        Mail::fake();
        [$owner, $organization] = $this->ownerAndOrganization();

        [$invitation, $token] = app(OrganizationInvitationService::class)->create($owner, $organization, [
            'email' => 'new@example.com',
            'role' => 'member',
        ]);

        $this->assertSame(hash('sha256', $token), $invitation->token_hash);
        $this->assertNotSame($token, $invitation->token_hash);
        $this->assertDatabaseMissing('invitations', ['token_hash' => $token]);
    }

    public function test_non_admin_member_cannot_create_an_invitation(): void
    {
        $member = $this->user('salesman');
        $organization = $this->organization('ORG-A');
        $member->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Member->value,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $this->actingAs($member)
            ->post('/organization/invitations', [
                'email' => 'blocked@example.com',
                'role' => 'member',
            ])
            ->assertForbidden();

        $this->assertDatabaseCount('invitations', 0);
    }

    public function test_new_user_can_accept_an_invitation_and_receive_membership_and_company_access(): void
    {
        Mail::fake();
        [$owner, $organization] = $this->ownerAndOrganization();
        $company = $this->company($organization, 'LHR');

        [$invitation, $token] = app(OrganizationInvitationService::class)->create($owner, $organization, [
            'email' => 'new@example.com',
            'role' => 'member',
            'company_id' => $company->id,
            'company_role' => 'cashier',
        ]);

        $this->get("/invitations/{$token}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Invitations/Accept')
                ->where('existingUser', false)
                ->where('invitation.email', 'new@example.com'));

        $this->post("/invitations/{$token}", [
            'name' => 'New User',
            'username' => 'new-user',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertRedirect(route('dashboard'));

        $user = User::query()->where('email', 'new@example.com')->firstOrFail();

        $this->assertAuthenticatedAs($user);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $user->id,
            'role' => 'member',
            'status' => 'active',
        ]);
        $this->assertDatabaseHas('company_user', [
            'company_id' => $company->id,
            'user_id' => $user->id,
            'role' => 'cashier',
        ]);
        $this->assertNotNull($invitation->fresh()->accepted_at);
        $this->assertSame($user->id, $invitation->fresh()->accepted_by_user_id);
        $this->assertDatabaseHas('audit_logs', [
            'organization_id' => $organization->id,
            'event' => 'organization.invitation_accepted',
        ]);
    }

    public function test_existing_user_can_accept_an_invitation_with_their_password(): void
    {
        Mail::fake();
        [$owner, $organization] = $this->ownerAndOrganization();
        $existing = $this->user('salesman');

        [, $token] = app(OrganizationInvitationService::class)->create($owner, $organization, [
            'email' => $existing->email,
            'role' => 'member',
        ]);

        $this->post("/invitations/{$token}", [
            'password' => 'password',
        ])->assertRedirect(route('dashboard'));

        $this->assertAuthenticatedAs($existing);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $existing->id,
            'role' => 'member',
            'status' => 'active',
        ]);
    }

    public function test_expired_invitation_cannot_be_accepted(): void
    {
        Mail::fake();
        [$owner, $organization] = $this->ownerAndOrganization();

        [$invitation, $token] = app(OrganizationInvitationService::class)->create($owner, $organization, [
            'email' => 'expired@example.com',
            'role' => 'member',
        ]);
        $invitation->update(['expires_at' => now()->subMinute()]);

        $this->get("/invitations/{$token}")->assertStatus(410);
        $this->post("/invitations/{$token}", [
            'name' => 'Expired User',
            'username' => 'expired-user',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertStatus(410);
    }

    public function test_revoked_invitation_cannot_be_accepted(): void
    {
        Mail::fake();
        [$owner, $organization] = $this->ownerAndOrganization();

        [$invitation, $token] = app(OrganizationInvitationService::class)->create($owner, $organization, [
            'email' => 'revoked@example.com',
            'role' => 'member',
        ]);

        $this->actingAs($owner)
            ->post("/organization/invitations/{$invitation->id}/revoke")
            ->assertRedirect();

        $this->get("/invitations/{$token}")->assertStatus(410);
    }

    public function test_company_from_another_organization_cannot_be_preassigned(): void
    {
        Mail::fake();
        [$owner, $organization] = $this->ownerAndOrganization();
        $foreignCompany = $this->company($this->organization('ORG-B'), 'WHL');

        $this->actingAs($owner)
            ->post('/organization/invitations', [
                'email' => 'new@example.com',
                'role' => 'member',
                'company_id' => $foreignCompany->id,
                'company_role' => 'cashier',
            ])
            ->assertSessionHasErrors('company_id');
    }

    public function test_owner_role_cannot_be_invited(): void
    {
        Mail::fake();
        [$owner, $organization] = $this->ownerAndOrganization();

        $this->actingAs($owner)
            ->post('/organization/invitations', [
                'email' => 'owner@example.com',
                'role' => 'owner',
            ])
            ->assertSessionHasErrors('role');
    }

    public function test_active_organization_member_cannot_be_invited_again(): void
    {
        Mail::fake();
        [$owner, $organization] = $this->ownerAndOrganization();
        $existing = $this->user('salesman');
        $existing->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Member->value,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $this->actingAs($owner)
            ->post('/organization/invitations', [
                'email' => $existing->email,
                'role' => 'member',
            ])
            ->assertSessionHasErrors('email');
    }

    public function test_invitation_list_renders_for_organization_admin(): void
    {
        Mail::fake();
        [$owner, $organization] = $this->ownerAndOrganization();
        app(OrganizationInvitationService::class)->create($owner, $organization, [
            'email' => 'list@example.com',
            'role' => 'member',
        ]);

        $this->actingAs($owner)
            ->get('/organization/invitations')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Organization/Invitations')
                ->has('invitations', 1)
                ->has('roles', 2)
                ->has('companyRoles', 3));
    }
}
