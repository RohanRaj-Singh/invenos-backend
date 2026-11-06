<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use Inertia\Testing\AssertableInertia as Assert;

class CompanySwitchTest extends CompanyTestCase
{
    public function test_user_can_switch_to_an_accessible_company(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $first = $this->company($organization, 'LHR');
        $second = $this->company($organization, 'NKN');

        $this->member($user, $first);
        $this->member($user, $second);

        $this->actingAs($user)
            ->withSession(['active_company_id' => $first->id])
            ->post('/company/switch', ['company_id' => $second->id])
            ->assertRedirect(route('dashboard'))
            ->assertSessionHas('active_company_id', $second->id)
            ->assertSessionHas('success');

        $this->actingAs($user)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('company.id', $second->id));
    }

    public function test_user_cannot_switch_to_a_foreign_company(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $accessible = $this->company($organization, 'LHR');
        $foreign = $this->company($this->organization('ORG-B'), 'NKN');

        $this->member($user, $accessible);

        $this->actingAs($user)
            ->withSession(['active_company_id' => $accessible->id])
            ->post('/company/switch', ['company_id' => $foreign->id])
            ->assertSessionHasErrors('company_id')
            ->assertSessionHas('active_company_id', $accessible->id);
    }

    public function test_user_cannot_switch_to_an_inactive_company(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $active = $this->company($organization, 'LHR');
        $inactive = $this->company($organization, 'NKN', 'inactive');

        $this->member($user, $active);
        $this->member($user, $inactive);

        $this->actingAs($user)
            ->withSession(['active_company_id' => $active->id])
            ->post('/company/switch', ['company_id' => $inactive->id])
            ->assertSessionHasErrors('company_id')
            ->assertSessionHas('active_company_id', $active->id);
    }

    public function test_user_cannot_switch_to_a_company_without_organization_membership(): void
    {
        $user = $this->user();
        $organization = $this->organization('ORG-A');
        $active = $this->company($organization, 'LHR');
        $inaccessible = $this->company($this->organization('ORG-B'), 'NKN');

        $this->member($user, $active);
        $this->member($user, $inaccessible, CompanyRole::Cashier, withOrganization: false);

        $this->actingAs($user)
            ->withSession(['active_company_id' => $active->id])
            ->post('/company/switch', ['company_id' => $inaccessible->id])
            ->assertSessionHasErrors('company_id')
            ->assertSessionHas('active_company_id', $active->id);
    }

    public function test_guest_cannot_switch_companies(): void
    {
        $company = $this->company($this->organization('ORG-A'), 'LHR');

        $this->post('/company/switch', ['company_id' => $company->id])
            ->assertRedirect('/login');
    }
}
