<?php

namespace Tests\Feature\Architecture;

use App\Http\Middleware\ResolveCompanyContext;
use App\Http\Middleware\ResolveOrganizationContext;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

/**
 * Company-scoped route-model binding is only safe if the company context
 * middleware runs first. Tests run with global access, so this asserts the
 * actual pipeline order instead of relying on a request outcome.
 */
class MiddlewarePriorityTest extends TestCase
{
    public function test_company_context_resolves_before_route_model_binding(): void
    {
        $route = collect(Route::getRoutes())
            ->first(fn ($route) => $route->getName() === 'stitching.orders.show');

        $this->assertNotNull($route, 'Expected a company-scoped bound route.');

        $middleware = app('router')->gatherRouteMiddleware($route);

        $organization = array_search(ResolveOrganizationContext::class, $middleware, true);
        $company = array_search(ResolveCompanyContext::class, $middleware, true);
        $bindings = array_search(SubstituteBindings::class, $middleware, true);

        $this->assertNotFalse($organization, 'Organization context middleware missing.');
        $this->assertNotFalse($company, 'Company context middleware missing.');
        $this->assertNotFalse($bindings, 'SubstituteBindings middleware missing.');

        $this->assertLessThan($company, $organization, 'Organization context must run before company context.');
        $this->assertLessThan($bindings, $company, 'Company context must run before route-model binding.');
    }
}
