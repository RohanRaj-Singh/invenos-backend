<?php

namespace App\Http\Middleware;

use App\Domains\Company\CompanyContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCompanyContext
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! app(CompanyContext::class)->hasCompany()) {
            if ($request->expectsJson()) {
                abort(403, 'No active company membership.');
            }

            return redirect()->route('company.no-company');
        }

        return $next($request);
    }
}
