<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Authorization\PermissionCatalog;
use App\Domains\Organization\OrganizationContext;
use App\Models\Company;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The workspace hub.
 *
 * Everything a user needs to pick and manage a company lives here: their
 * companies, the create action, per-company access editing, and the links to
 * team / catalog / activity / system. It renders without an active company and
 * without an active organization, so platform administrators can use it too.
 */
class WorkspaceController extends Controller
{
    public function index(Request $request, OrganizationContext $context): Response
    {
        $organization = $context->organization();
        $user = $request->user();
        $currentCompanyId = app(CompanyContext::class)->id();

        $managedCompanies = [];
        $assignableUsers = [];
        $roles = [];

        if ($organization !== null) {
            $currentUserId = $user->id;

            $managedCompanies = $organization->companies()
                ->with(['users' => fn ($query) => $query->orderBy('name')])
                ->orderBy('name')
                ->get()
                ->map(fn (Company $company) => [
                    'id' => $company->id,
                    'name' => $company->name,
                    'code' => $company->code,
                    'legal_name' => $company->legal_name,
                    'status' => $company->status,
                    'is_member' => $company->users->contains('id', $currentUserId),
                    'is_current' => $company->id === $currentCompanyId,
                    'members' => $company->users->map(fn (User $member) => [
                        'id' => $member->id,
                        'name' => $member->name,
                        'username' => $member->username,
                        'role' => $member->pivot->role,
                    ])->values()->all(),
                ])
                ->values()
                ->all();

            $assignableUsers = $organization->users()
                ->wherePivot('status', 'active')
                ->orderBy('name')
                ->get()
                ->map(fn (User $member) => [
                    'id' => $member->id,
                    'name' => $member->name,
                    'username' => $member->username,
                    'role' => $member->role,
                    'active' => $member->active,
                    'organization_role' => $member->pivot->role,
                ])
                ->values()
                ->all();

            $roles = collect(CompanyRole::cases())
                ->map(fn (CompanyRole $role) => [
                    'value' => $role->value,
                    'label' => $role->label(),
                ])
                ->values()
                ->all();
        }

        $isOrganizationAdmin = $context->isAdmin()
            || $context->can(PermissionCatalog::ORGANIZATION_ADMIN);

        return Inertia::render('Workspace/Index', [
            'organization' => $organization?->only(['id', 'name', 'code']),
            'managedCompanies' => $managedCompanies,
            'users' => $assignableUsers,
            'roles' => $roles,
            'currentCompanyId' => $currentCompanyId,
            'canCreateCompany' => $isOrganizationAdmin
                || $context->can('organization.companies.create'),
            'canManageCompanyAccess' => $isOrganizationAdmin
                || $context->can('organization.companies.members.manage'),
            // Platform administration is a section of the workspace, so the hub
            // is told once whether to render it rather than guessing per link.
            'canUseSystem' => $user->isAdmin(),
        ]);
    }
}
