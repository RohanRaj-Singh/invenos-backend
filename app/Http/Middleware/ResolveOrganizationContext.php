<?php

namespace App\Http\Middleware;

use App\Domains\Organization\OrganizationContext;
use App\Domains\Organization\Services\OrganizationResolver;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class ResolveOrganizationContext
{
    public function __construct(
        private readonly OrganizationContext $context,
        private readonly OrganizationResolver $resolver,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        // New request, new context: never reuse a previous request's memo in
        // tests or any long-lived runtime.
        $this->resolver->flushMemo();

        $user = $request->user();

        if ($user === null || ! $user->active || $user->trashed()) {
            $this->context->clear();

            return $next($request);
        }

        $accessibleOrganizations = $this->resolver->accessibleOrganizations($user);
        $sessionOrganizationId = $request->session()->get('active_organization_id');
        $sessionOrganizationId = is_numeric($sessionOrganizationId) ? (int) $sessionOrganizationId : null;

        $organization = $this->resolver->resolve($user, $sessionOrganizationId, $accessibleOrganizations);

        if ($sessionOrganizationId !== null && ($organization === null || $organization->id !== $sessionOrganizationId)) {
            $request->session()->forget('active_organization_id');
            Log::warning('Cleared inaccessible active organization from session.', [
                'user_id' => $user->id,
                'organization_id' => $sessionOrganizationId,
            ]);
        }

        if ($organization !== null && $sessionOrganizationId !== $organization->id) {
            $request->session()->put('active_organization_id', $organization->id);
        }

        $this->context->set(
            $organization,
            $accessibleOrganizations,
            $organization ? $this->resolver->roleFor($user, $organization) : null,
        );

        return $next($request);
    }
}
