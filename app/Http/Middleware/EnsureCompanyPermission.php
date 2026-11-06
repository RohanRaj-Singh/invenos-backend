<?php

namespace App\Http\Middleware;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Authorization\PermissionCatalog;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCompanyPermission
{
    public function handle(Request $request, Closure $next, string $module, string $action): Response
    {
        $permission = PermissionCatalog::companyPermission($module, $action);

        if (! app(AuthorizationService::class)->currentCompanyAllows($request->user(), $permission)) {
            abort(403, 'You do not have permission to perform this action in the active company.');
        }

        return $next($request);
    }
}
