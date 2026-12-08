<?php

namespace App\Support;

use Closure;
use Illuminate\Support\Facades\Cache;
use Throwable;

/**
 * A cache that can never be the reason a request fails.
 *
 * A miss, an expired key or a broken cache all fall back to the authoritative
 * callback. Failures are reported rather than swallowed silently.
 */
final class SafeCache
{
    public static function remember(string $key, int $ttlSeconds, Closure $callback): mixed
    {
        try {
            return Cache::remember($key, $ttlSeconds, $callback);
        } catch (Throwable $exception) {
            report($exception);

            return $callback();
        }
    }

    public static function forget(string $key): void
    {
        try {
            Cache::forget($key);
        } catch (Throwable $exception) {
            report($exception);
        }
    }
}
