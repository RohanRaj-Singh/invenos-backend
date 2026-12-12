<?php

namespace App\Http\Controllers\Stitching\Concerns;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\CompanyContext;
use Illuminate\Http\Request;

trait AuthorizesStitching
{
    /**
     * Lookup endpoints are shared by several workflows (order entry, profile
     * management), so they accept any operational stitching permission rather
     * than only stitching.view. Company context is still required and the
     * data returned stays limited to what the workflow needs.
     */
    protected function authorizeStitchingAny(Request $request, string ...$permissions): void
    {
        $company = app(CompanyContext::class)->requireCompany();
        $authorization = app(AuthorizationService::class);

        foreach ($permissions as $permission) {
            if ($authorization->companyAllows($request->user(), $company, $permission)) {
                return;
            }
        }

        abort(403, 'You do not have permission to perform this action in the active company.');
    }
}
