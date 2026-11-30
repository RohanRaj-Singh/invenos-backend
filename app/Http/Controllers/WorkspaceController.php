<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Company\Services\BusinessTypeRegistry;
use App\Domains\Company\Services\CompanyBusinessTypeService;
use App\Domains\Organization\Services\OrganizationAuditService;
use App\Domains\Authorization\PermissionCatalog;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Domains\Organization\OrganizationContext;
use App\Domains\Organization\Services\OrganizationResolver;
use App\Models\Company;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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
    public function __construct(
        private readonly BusinessTypeRegistry $businessTypes,
        private readonly CompanyBusinessTypeService $businessTypeChanges,
        private readonly OrganizationResolver $organizationResolver,
        private readonly OrganizationAuditService $organizationAudit,
    ) {}

    public function index(Request $request, OrganizationContext $context): Response
    {
        $organization = $context->organization();
        $user = $request->user();
        $currentCompanyId = app(CompanyContext::class)->id();

        $managedCompanies = [];
        $assignableUsers = [];
        $roles = [];
        $accessibleOrganizations = $context->accessibleOrganizations();
        $isOrganizationAdmin = $context->isAdmin()
            || $context->can(PermissionCatalog::ORGANIZATION_ADMIN);

        if ($organization !== null) {
            $currentUserId = $user->id;

            $companyQuery = $organization->companies()
                ->with(['users' => fn ($query) => $query->orderBy('name')]);

            if (! $isOrganizationAdmin) {
                $companyQuery->whereHas('users', fn ($query) => $query
                    ->whereKey($currentUserId)
                    ->where('company_user.status', 'active'));
            }

            $managedCompanies = $companyQuery
                ->orderBy('name')
                ->get()
                ->map(fn (Company $company) => [
                    'id' => $company->id,
                    'name' => $company->name,
                    'code' => $company->code,
                    'legal_name' => $company->legal_name,
                    'status' => $company->status,
                    'business_type' => $company->business_type ?: $this->businessTypes->default(),
                    'business_type_label' => $this->businessTypes->label(
                        $company->business_type ?: $this->businessTypes->default(),
                    ),
                    'can_change_business_type' => $this->businessTypeChanges->canChangeAny($company),
                    'is_member' => $company->users->contains('id', $currentUserId),
                    'my_role' => $company->users->firstWhere('id', $currentUserId)?->pivot->role,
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

        return Inertia::render('Workspace/Index', [
            'organization' => $organization?->only(['id', 'name', 'code']),
            'accessibleOrganizations' => $accessibleOrganizations->map(fn (Organization $item) => [
                'id' => $item->id,
                'name' => $item->name,
                'code' => $item->code,
            ])->values()->all(),
            'canCreateOrganization' => $accessibleOrganizations->isEmpty(),
            'canSelectOrganization' => $organization === null && $accessibleOrganizations->isNotEmpty(),
            'managedCompanies' => $managedCompanies,
            'users' => $assignableUsers,
            'roles' => $roles,
            'businessTypes' => $this->businessTypes->options(),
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

    /**
     * First-run organization creation for a signed-in user with no accessible
     * organization. The existing company creation flow then creates the first
     * company; no separate onboarding tables or roles are introduced.
     */
    public function storeOrganization(Request $request): \Illuminate\Http\RedirectResponse
    {
        $user = $request->user();

        if ($this->organizationResolver->accessibleOrganizations($user)->isNotEmpty()) {
            abort(403, 'You already belong to an organization.');
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:50', 'unique:organizations,code'],
        ]);

        $organization = DB::transaction(function () use ($data, $user) {
            $baseCode = substr(strtoupper(\Illuminate\Support\Str::slug($data['name'], '-')) ?: 'ORG', 0, 50);
            $code = ($data['code'] ?? null) ?: $baseCode;
            $suffix = 2;

            while (Organization::where('code', $code)->exists()) {
                $code = $baseCode . '-' . $suffix++;
            }

            $organization = Organization::create([
                'name' => $data['name'],
                'code' => $code,
                'status' => 'active',
            ]);

            $user->organizations()->attach($organization->id, [
                'role' => OrganizationRole::Owner->value,
                'status' => 'active',
                'joined_at' => now(),
            ]);

            return $organization;
        });

        $this->organizationAudit->log(
            $user,
            $organization,
            'organization.created',
            "Organization '{$organization->name}' created.",
        );

        $request->session()->put('active_organization_id', $organization->id);
        $request->session()->forget('active_company_id');
        $request->session()->regenerate();

        return redirect()->route('workspace.index')
            ->with('success', 'Business created. Add your first company to continue.');
    }
}
