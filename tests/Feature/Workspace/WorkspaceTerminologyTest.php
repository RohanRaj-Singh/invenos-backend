<?php

namespace Tests\Feature\Workspace;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class WorkspaceTerminologyTest extends CompanyTestCase
{
    public function test_workspace_lists_the_users_companies_without_an_organization_switcher(): void
    {
        $organization = $this->organization('WS');
        $companyA = $this->company($organization, 'WSA');
        $companyB = $this->company($organization, 'WSB');
        $user = $this->user();
        $this->member($user, $companyA, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);
        $this->member($user, $companyB, CompanyRole::Admin);

        $this->actingInCompany($user, $companyA)
            ->get('/workspace')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Workspace/Index')
                // Both companies this user can open are offered, under one business.
                ->has('companies', 2)
                ->where('organization.id', $organization->id));
    }

    public function test_workspace_view_does_not_expose_multiple_organizations(): void
    {
        $organization = $this->organization('WS');
        $company = $this->company($organization, 'WSA');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $response = $this->actingInCompany($user, $company)->get('/workspace');

        $response->assertOk();

        // The page still lists accessible organizations for the backend contract,
        // but the single-workspace UI never renders a switcher for them.
        $this->assertStringNotContainsString('Switch business group', (string) $response->getContent());
        $this->assertStringNotContainsString('Choose a business group', (string) $response->getContent());
    }

    public function test_organization_select_route_still_resolves_for_compatibility(): void
    {
        $organization = $this->organization('WS');
        $company = $this->company($organization, 'WSA');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingInCompany($user, $company)
            ->get('/organization/select')
            ->assertRedirect(route('workspace.index'));
    }
}
