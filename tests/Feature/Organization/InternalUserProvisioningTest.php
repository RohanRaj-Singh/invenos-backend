<?php

namespace Tests\Feature\Organization;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class InternalUserProvisioningTest extends CompanyTestCase
{
    public function test_owner_can_create_a_user_with_multiple_company_roles(): void
    {
        $owner = $this->user('salesman');
        $organization = $this->organization('PROV');
        $first = $this->company($organization, 'PROV-A');
        $second = $this->company($organization, 'PROV-B');
        $this->organizationOwner($owner, $organization);
        $this->member($owner, $first, CompanyRole::Admin);

        $response = $this->actingAs($owner)
            ->post('/organization/members', [
                'name' => 'Provisioned Person',
                'email' => 'provisioned@example.com',
                'username' => 'provisioned.user',
                'role' => OrganizationRole::Member->value,
                'companies' => [
                    ['id' => $first->id, 'role' => CompanyRole::Admin->value],
                    ['id' => $second->id, 'role' => CompanyRole::Salesman->value],
                ],
            ])
            ->assertRedirect(route('organization.members.index'))
            ->assertSessionHas('success')
            ->assertSessionHas('initial_credentials');

        $credentials = session('initial_credentials');
        $user = User::where('email', 'provisioned@example.com')->firstOrFail();

        $this->assertSame('provisioned.user', $user->username);
        $this->assertTrue($user->active);
        $this->assertTrue(Hash::check($credentials['password'], $user->password));
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $user->id,
            'role' => OrganizationRole::Member->value,
            'status' => 'active',
        ]);
        $this->assertDatabaseHas('company_user', [
            'company_id' => $first->id,
            'user_id' => $user->id,
            'role' => CompanyRole::Admin->value,
        ]);
        $this->assertDatabaseHas('company_user', [
            'company_id' => $second->id,
            'user_id' => $user->id,
            'role' => CompanyRole::Salesman->value,
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'organization_id' => $organization->id,
            'event' => 'organization.user_created',
            'user_id' => $owner->id,
        ]);
        $this->assertDatabaseMissing('audit_logs', [
            'description' => $credentials['password'],
        ]);
        $response->assertSessionHasNoErrors();
    }

    public function test_duplicate_email_is_rejected(): void
    {
        $owner = $this->user('salesman');
        $organization = $this->organization('DUP');
        $this->organizationOwner($owner, $organization);

        User::create([
            'name' => 'Existing',
            'username' => 'existing-user',
            'email' => 'duplicate@example.com',
            'password' => 'password',
            'role' => 'salesman',
            'active' => true,
        ]);

        $this->actingAs($owner)
            ->post('/organization/members', [
                'name' => 'Another',
                'email' => 'duplicate@example.com',
                'role' => OrganizationRole::Member->value,
                'companies' => [],
            ])
            ->assertSessionHasErrors('email');
    }

    public function test_non_admin_cannot_create_a_user(): void
    {
        $member = $this->user('salesman');
        $organization = $this->organization('BLOCK');
        $member->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Member->value,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $this->actingAs($member)
            ->post('/organization/members', [
                'name' => 'Blocked',
                'email' => 'blocked@example.com',
                'role' => OrganizationRole::Member->value,
                'companies' => [],
            ])
            ->assertForbidden();

        $this->assertDatabaseMissing('users', ['email' => 'blocked@example.com']);
    }

    public function test_add_person_page_exposes_company_assignments(): void
    {
        $owner = $this->user('salesman');
        $organization = $this->organization('PAGE');
        $company = $this->company($organization, 'PAGE-A');
        $this->organizationOwner($owner, $organization);

        $this->actingAs($owner)
            ->get('/organization/members/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Organization/CreateMember')
                ->where('organization.id', $organization->id)
                ->has('companies', 1)
                ->where('companies.0.id', $company->id)
                ->has('companyRoles', 2));
    }

    public function test_platform_admin_can_deactivate_and_activate_an_account(): void
    {
        $platformAdmin = $this->user('admin');
        $target = $this->user('salesman');

        $this->actingAs($platformAdmin)
            ->put("/platform/users/{$target->id}", ['active' => false])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertFalse($target->fresh()->active);

        $this->post('/logout');

        $this->post('/login', [
            'login' => $target->email,
            'password' => 'password',
        ])->assertSessionHasErrors('login');
        $this->assertGuest();

        $this->actingAs($platformAdmin)
            ->put("/platform/users/{$target->id}", ['active' => true])
            ->assertRedirect();

        $this->post('/logout');

        $this->post('/login', [
            'login' => $target->email,
            'password' => 'password',
        ])->assertRedirect(route('workspace.index'));
    }

    public function test_invitation_routes_are_not_registered(): void
    {
        $this->get('/invitations/any-token')->assertNotFound();
        $this->get('/organization/invitations')->assertNotFound();
    }
}
