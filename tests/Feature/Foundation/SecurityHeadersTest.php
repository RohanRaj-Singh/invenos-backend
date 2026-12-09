<?php

namespace Tests\Feature\Foundation;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SecurityHeadersTest extends TestCase
{
    use RefreshDatabase;

    public function test_baseline_browser_headers_are_present(): void
    {
        $response = $this->get('/setup');

        $response->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
            ->assertHeader(
                'Content-Security-Policy',
                "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'",
            );

        $this->assertFalse($response->headers->has('Strict-Transport-Security'));
    }

    public function test_hsts_is_opt_in_and_https_only(): void
    {
        config(['security.hsts_max_age' => 31536000]);

        $https = $this->get('https://shop.example.com/setup');
        $https->assertHeader('Strict-Transport-Security', 'max-age=31536000');

        $http = $this->get('http://shop.example.com/setup');
        $this->assertFalse($http->headers->has('Strict-Transport-Security'));
    }
}
