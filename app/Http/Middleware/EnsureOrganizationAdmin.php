<?php

namespace App\Http\Middleware;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Authorization\PermissionCatalog;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureOrganizationAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! app(AuthorizationService::class)->currentOrganizationAllows(
            $request->user(),
            PermissionCatalog::ORGANIZATION_ADMIN,
        )) {
            abort(403, 'You do not have organization administration access.');
        }

        return $next($request);
    }
}
