<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Company\Services\BusinessTypeRegistry;
use App\Domains\Company\Services\CompanyBusinessTypeService;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Domains\Organization\OrganizationContext;
use App\Domains\Organization\Services\OrganizationAuditService;
use App\Models\Company;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CompanyManagementController extends Controller
{
    public function __construct(
        private readonly OrganizationAuditService $audit,
        private readonly WorkspaceController $hub,
        private readonly BusinessTypeRegistry $businessTypes,
        private readonly CompanyBusinessTypeService $businessTypeChanges,
    ) {}

    /**
     * /organization/companies is the legacy address for company management.
     * It renders the workspace hub so there is one company-management screen.
     */
    public function index(Request $request, OrganizationContext $context): Response
    {
        abort_unless($context->organization() !== null, 403, 'No active organization context.');

        return $this->hub->index($request, $context);
    }

    public function store(Request $request, OrganizationContext $context): RedirectResponse
    {
        $organization = $context->organization();
        abort_unless($organization !== null, 403, 'No active organization context.');

        $data = $this->validated($request, $organization->id);
        $isFirstCompany = $organization->companies()->count() === 0;

        $company = DB::transaction(function () use ($data, $organization, $request) {
            $company = $organization->companies()->create([
                'name' => $data['name'],
                'code' => $data['code'],
                'legal_name' => $data['legal_name'] ?? null,
                'status' => $data['status'],
                'business_type' => $data['business_type'] ?? $this->businessTypes->default(),
            ]);

            $user = $request->user();
            $user->organizations()->syncWithoutDetaching([
                $organization->id => [
                    'role' => OrganizationRole::Admin->value,
                    'status' => 'active',
                    'joined_at' => now(),
                ],
            ]);
            $company->users()->syncWithoutDetaching([
                $user->id => ['role' => CompanyRole::Admin->value],
            ]);

            // A new company starts with an empty operational assortment. The
            // shared catalog stays available through the inventory import flow.

            return $company;
        });

        $this->audit->log(
            $request->user(),
            $organization,
            'company.created',
            "Company '{$company->name}' created.",
            $company,
        );

        if ($isFirstCompany) {
            $request->session()->put('active_company_id', $company->id);
            $request->session()->put('active_organization_id', $organization->id);
            $request->session()->regenerate();

            return redirect()->route('dashboard')
                ->with('success', "Welcome to {$company->name}. Your workspace is ready.");
        }

        return back()->with('success', "Company '{$company->name}' created.");
    }

    public function update(Request $request, Company $company, OrganizationContext $context): RedirectResponse
    {
        $organization = $context->organization();
        abort_unless($organization !== null, 403, 'No active organization context.');
        $this->ensureCompanyBelongs($company, $organization->id);

        $data = $this->validated($request, $organization->id, $company->id);

        if ($company->id === app(CompanyContext::class)->id() && $data['status'] === 'inactive') {
            throw ValidationException::withMessages([
                'status' => 'Switch to another company before deactivating the active company.',
            ]);
        }

        $newBusinessType = $data['business_type'] ?? $company->business_type ?? $this->businessTypes->default();

        if (! $this->businessTypeChanges->canChange($company, $newBusinessType)) {
            throw ValidationException::withMessages([
                'business_type' => 'The business type cannot be changed after operational documents exist.',
            ]);
        }

        $company->update([
            'name' => $data['name'],
            'code' => $data['code'],
            'legal_name' => $data['legal_name'] ?? null,
            'status' => $data['status'],
            'business_type' => $newBusinessType,
        ]);

        $this->audit->log(
            $request->user(),
            $organization,
            'company.updated',
            "Company '{$company->name}' updated.",
            $company,
        );

        return back()->with('success', "Company '{$company->name}' updated.");
    }

    public function syncMembers(Request $request, Company $company, OrganizationContext $context): RedirectResponse
    {
        $organization = $context->organization();
        abort_unless($organization !== null, 403, 'No active organization context.');
        $this->ensureCompanyBelongs($company, $organization->id);

        $data = $request->validate([
            'members' => ['array'],
            'members.*.user_id' => [
                'required',
                'integer',
                Rule::exists('users', 'id')->whereNull('deleted_at'),
            ],
            'members.*.role' => [
                'required',
                Rule::in(array_map(fn (CompanyRole $role) => $role->value, CompanyRole::cases())),
            ],
        ]);

        $members = collect($data['members'] ?? [])
            ->unique('user_id')
            ->mapWithKeys(fn (array $member) => [
                (int) $member['user_id'] => ['role' => $member['role']],
            ]);

        $hasAdmin = $members->contains(
            fn (array $pivot) => $pivot['role'] === CompanyRole::Admin->value
        );

        if ($members->isEmpty() || ! $hasAdmin) {
            throw ValidationException::withMessages([
                'members' => 'A company must have at least one company admin.',
            ]);
        }

        $activeOrganizationMembers = DB::table('organization_user')
            ->where('organization_id', $organization->id)
            ->where('status', 'active')
            ->whereIn('user_id', $members->keys())
            ->pluck('user_id')
            ->map(fn ($id) => (int) $id);

        if ($members->keys()->diff($activeOrganizationMembers)->isNotEmpty()) {
            throw ValidationException::withMessages([
                'members' => 'Only active organization members can be assigned to a company. Invite the user to the organization first.',
            ]);
        }

        DB::transaction(function () use ($company, $members) {
            $company->users()->sync($members->all());
        });

        $this->audit->log(
            $request->user(),
            $organization,
            'company.members_updated',
            "Members for '{$company->name}' updated.",
            $company,
        );

        return back()->with('success', "Members for '{$company->name}' updated.");
    }

    private function validated(Request $request, int $organizationId, ?int $ignoreCompanyId = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('companies', 'code')
                    ->where('organization_id', $organizationId)
                    ->ignore($ignoreCompanyId),
            ],
            'legal_name' => ['nullable', 'string', 'max:255'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'business_type' => ['nullable', 'string', Rule::in(array_keys($this->businessTypes->all()))],
        ]);
    }

    private function ensureCompanyBelongs(Company $company, int $organizationId): void
    {
        abort_unless($company->organization_id === $organizationId, 404);
    }
}
