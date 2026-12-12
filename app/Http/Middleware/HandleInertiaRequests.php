<?php

namespace App\Http\Middleware;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\CompanyContext;
use App\Domains\Organization\OrganizationContext;
use App\Domains\Organization\Services\OrganizationResolver;
use App\Domains\Settings\Services\SettingService;
use App\Models\Company;
use App\Models\Organization;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $companyContext = app(CompanyContext::class);
        $organizationContext = app(OrganizationContext::class);
        $organizationResolver = app(OrganizationResolver::class);
        $company = $companyContext->company();
        $organization = $organizationContext->organization();

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'username' => $user->username,
                    'email' => $user->email,
                    'role' => $user->role,
                    'active' => $user->active,
                    'is_platform_admin' => $user->isAdmin(),
                    'is_primary_admin' => $user->isPrimaryAdmin(),
                ] : null,
            ],
            'company' => $company ? $this->companyPayload($company) : null,
            'organization' => $organization ? [
                'id' => $organization->id,
                'name' => $organization->name,
                'code' => $organization->code,
            ] : null,
            'organizations' => $user
                ? $organizationContext->accessibleOrganizations()
                    ->map(function (Organization $accessible) use ($user, $organizationResolver) {
                        $role = $organizationResolver->roleFor($user, $accessible);

                        return [
                            'id' => $accessible->id,
                            'name' => $accessible->name,
                            'code' => $accessible->code,
                            'role' => $role?->value,
                            'is_admin' => $role?->isAdmin() ?? false,
                        ];
                    })
                    ->values()
                    ->all()
                : [],
            'organizationAdmin' => $organizationContext->isAdmin(),
            'organizationRole' => $organizationContext->role()?->value,
            // The active company membership role. `auth.user.role` is the legacy
            // platform flag and says nothing about a user's role in a company.
            'companyRole' => $companyContext->role()?->label(),
            'organizationPermissions' => $organizationContext->permissions(),
            'companies' => $companyContext->accessibleCompanies()
                ->map(fn (Company $accessible) => $this->companyPayload($accessible))
                ->values()
                ->all(),
            'permissions' => $companyContext->permissions(),
            'capabilities' => $companyContext->canonicalPermissions(),
            'companyCapabilities' => $company
                ? app(\App\Domains\Company\Services\CompanyCapabilityService::class)->enabled($company)
                : [],
            'catalogManage' => $user
                ? app(AuthorizationService::class)->catalogAllows($user)
                : false,
            'discountLimit' => $company && $user
                ? app(AuthorizationService::class)->companyDiscountLimit($user, $company)
                : null,
            'settings' => fn () => app(SettingService::class)->get(),
            'notifications' => fn () => app(\App\Domains\Warehouse\Services\NotificationInboxService::class)
                ->forUser($user, $company),
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'info' => fn () => $request->session()->get('info'),
                'initial_credentials' => fn () => $request->session()->get('initial_credentials'),
            ],
        ];
    }

    private function companyPayload(Company $company): array
    {
        $businessTypes = app(\App\Domains\Company\Services\BusinessTypeRegistry::class);
        $businessType = $company->business_type ?: $businessTypes->default();

        return [
            'id' => $company->id,
            'name' => $company->name,
            'code' => $company->code,
            'status' => $company->status,
            'business_type' => $businessType,
            'business_type_label' => $businessTypes->label($businessType),
            'organization' => [
                'id' => $company->organization->id,
                'name' => $company->organization->name,
                'code' => $company->organization->code,
            ],
        ];
    }
}
