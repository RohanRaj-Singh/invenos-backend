<?php

namespace App\Http\Middleware;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Services\CompanyCapabilityService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCompanyCapability
{
    public function __construct(
        private readonly CompanyContext $companyContext,
        private readonly CompanyCapabilityService $capabilities,
    ) {}

    public function handle(Request $request, Closure $next, string $capability): Response
    {
        $company = $this->companyContext->company();

        abort_unless($company !== null && $this->capabilities->isEnabled($company, $capability), 404);

        return $next($request);
    }
}
