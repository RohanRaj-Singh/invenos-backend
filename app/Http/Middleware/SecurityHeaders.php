<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Baseline browser protections that every response can carry.
 *
 * The CSP deliberately sets only directives that do not constrain the
 * application's scripts or styles: a stricter script policy needs a nonce-aware
 * Vite/Inertia integration and should be staged first. HSTS is opt-in because a
 * customer must have working HTTPS on every host it covers.
 */
class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $headers = [
            'X-Content-Type-Options' => 'nosniff',
            'Referrer-Policy' => 'strict-origin-when-cross-origin',
            'Permissions-Policy' => 'camera=(), microphone=(), geolocation=()',
            'X-Frame-Options' => 'SAMEORIGIN',
            'Content-Security-Policy' => "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'",
            'X-Permitted-Cross-Domain-Policies' => 'none',
        ];

        foreach ($headers as $name => $value) {
            if (! $response->headers->has($name)) {
                $response->headers->set($name, $value);
            }
        }

        $hsts = (int) config('security.hsts_max_age', 0);
        $localHosts = ['localhost', '127.0.0.1', '::1'];

        if ($hsts > 0 && $request->isSecure() && ! in_array($request->getHost(), $localHosts, true)) {
            $response->headers->set('Strict-Transport-Security', "max-age={$hsts}");
        }

        return $response;
    }
}
