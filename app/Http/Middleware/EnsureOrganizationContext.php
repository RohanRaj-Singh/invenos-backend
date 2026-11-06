<?php

namespace App\Http\Middleware;

use App\Domains\Organization\OrganizationContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureOrganizationContext
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! app(OrganizationContext::class)->hasOrganization()) {
            if ($request->expectsJson()) {
                abort(403, 'No active organization context.');
            }

            return redirect()->route('organization.select');
        }

        return $next($request);
    }
}
