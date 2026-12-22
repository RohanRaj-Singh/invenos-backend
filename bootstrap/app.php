<?php

use App\Http\Middleware\EnsureCompanyCapability;
use App\Http\Middleware\EnsureCompanyContext;
use App\Http\Middleware\EnsureCompanyPermission;
use App\Http\Middleware\EnsureOrganizationAdmin;
use App\Http\Middleware\EnsureOrganizationContext;
use App\Http\Middleware\EnsureOrganizationPermission;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\ResolveCompanyContext;
use App\Http\Middleware\ResolveOrganizationContext;
use App\Support\StorageDirectory;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // The edge terminates TLS and forwards the request over plain HTTP.
        // Without trusting its forwarding headers the application believes it
        // is on http://, which breaks secure cookies, HSTS and any absolute
        // URL it generates.
        $middleware->trustProxies('*', Request::HEADER_X_FORWARDED_FOR
            | Request::HEADER_X_FORWARDED_HOST
            | Request::HEADER_X_FORWARDED_PORT
            | Request::HEADER_X_FORWARDED_PROTO
            | Request::HEADER_X_FORWARDED_PREFIX
            | Request::HEADER_X_FORWARDED_AWS_ELB);

        $middleware->web(append: [
            ResolveOrganizationContext::class,
            ResolveCompanyContext::class,
            // Password changes and administrative resets invalidate other
            // browser sessions without preventing multiple devices.
            \Illuminate\Session\Middleware\AuthenticateSession::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
            \App\Http\Middleware\SecurityHeaders::class,
        ]);

        // Company context must resolve before route-model binding. Otherwise a
        // binding for a company-scoped model runs with no company in context
        // and falls back to fail-closed (404) in production.
        $middleware->prependToPriorityList(
            \Illuminate\Routing\Middleware\SubstituteBindings::class,
            ResolveOrganizationContext::class,
        );
        $middleware->prependToPriorityList(
            \Illuminate\Routing\Middleware\SubstituteBindings::class,
            ResolveCompanyContext::class,
        );

        $middleware->alias([
            'company.required' => EnsureCompanyContext::class,
            'company.capability' => EnsureCompanyCapability::class,
            'company.permission' => EnsureCompanyPermission::class,
            'organization.required' => EnsureOrganizationContext::class,
            'organization.admin' => EnsureOrganizationAdmin::class,
            'organization.permission' => EnsureOrganizationPermission::class,
        ]);
    })
    ->booting(function (): void {
        // A packaged deployment boots on a bare filesystem: the storage tree
        // may be a freshly mounted volume with none of Laravel's expected
        // directories. Blade, dompdf and the loggers all need somewhere to
        // write, and each of them fails in a different way when it is
        // missing. Creating the tree once here keeps that failure in one
        // place instead of scattered through the request.
        app(StorageDirectory::class)->ensureExists();
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // A JSON client must get a JSON error. Inline creation from POS and
        // Purchase Bill posts with `Accept: application/json`; rendering a
        // redirect instead left the browser following it, receiving 200 HTML,
        // and reporting a generic failure with no field detail. Inertia does not
        // send an Accept header that satisfies expectsJson(), so its navigations
        // still redirect as before.
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
