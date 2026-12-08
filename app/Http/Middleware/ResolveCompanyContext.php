<?php

namespace App\Http\Middleware;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Services\CompanyCapabilityService;
use App\Domains\Company\Services\CompanyResolver;
use App\Domains\Organization\OrganizationContext;
use App\Domains\Organization\Services\OrganizationResolver;
use App\Domains\Settings\Services\CompanySettingService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class ResolveCompanyContext
{
    public function __construct(
        private readonly CompanyContext $context,
        private readonly CompanyResolver $resolver,
        private readonly OrganizationContext $organizationContext,
        private readonly OrganizationResolver $organizationResolver,
        private readonly \App\Domains\Authorization\AuthorizationService $authorization,
        private readonly CompanyCapabilityService $capabilities,
        private readonly CompanySettingService $settings,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        // New request, new context: clear request-scoped resolution memos.
        $this->resolver->flushMemo();
        $this->authorization->flushMemo();
        $this->capabilities->flushMemo();
        $this->settings->flushMemo();

        $user = $request->user();

        if ($user === null) {
            $this->context->clear();

            return $next($request);
        }

        if (! $user->active || $user->trashed()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            $this->context->clear();

            if ($request->expectsJson()) {
                return response()->json(['message' => 'This account is inactive.'], 403);
            }

            if ($request->routeIs('login', 'register', 'password.*')) {
                return $next($request);
            }

            return redirect()->route('login');
        }

        $accessibleCompanies = $this->resolver->accessibleCompanies($user);
        $sessionCompanyId = $request->session()->get('active_company_id');
        $sessionCompanyId = is_numeric($sessionCompanyId) ? (int) $sessionCompanyId : null;
        $organization = $this->organizationContext->organization();

        if ($organization !== null) {
            $accessibleCompanies = $accessibleCompanies
                ->where('organization_id', $organization->id)
                ->values();

            $company = $this->resolver->resolve($user, $sessionCompanyId, $accessibleCompanies);

            if ($sessionCompanyId !== null && ($company === null || $company->id !== $sessionCompanyId)) {
                $request->session()->forget('active_company_id');
                Log::warning('Cleared inaccessible active company from session.', [
                    'user_id' => $user->id,
                    'company_id' => $sessionCompanyId,
                    'organization_id' => $organization->id,
                ]);
            }

            if ($company !== null && $sessionCompanyId !== $company->id) {
                $request->session()->put('active_company_id', $company->id);
            }
        } elseif ($accessibleCompanies->count() === 1) {
            $company = $accessibleCompanies->first();
            $organization = $company->organization;

            $this->organizationContext->set(
                $organization,
                $this->organizationContext->accessibleOrganizations(),
                $this->organizationResolver->roleFor($user, $organization),
            );

            $sessionOrganizationId = $request->session()->get('active_organization_id');
            if (! is_numeric($sessionOrganizationId) || (int) $sessionOrganizationId !== $organization->id) {
                $request->session()->put('active_organization_id', $organization->id);
            }
        } else {
            $company = null;

            if ($sessionCompanyId !== null) {
                $request->session()->forget('active_company_id');
                Log::warning('Cleared active company while no organization context was resolved.', [
                    'user_id' => $user->id,
                    'company_id' => $sessionCompanyId,
                ]);
            }
        }

        $this->context->set(
            $company,
            $accessibleCompanies,
            $company ? $this->resolver->roleFor($user, $company) : null,
        );

        if ($company !== null) {
            $this->context->setEffectivePermissions(
                $this->authorization->companyPermissions($user, $company),
            );
        }

        return $next($request);
    }
}
