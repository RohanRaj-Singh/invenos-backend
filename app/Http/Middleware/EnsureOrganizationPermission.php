<?php

namespace App\Http\Middleware;

use App\Domains\Authorization\AuthorizationService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureOrganizationPermission
{
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        if (! app(AuthorizationService::class)->currentOrganizationAllows($request->user(), $permission)) {
            abort(403, 'You do not have permission to perform this action in the active organization.');
        }

        return $next($request);
    }
}
