<?php

namespace Tests\Feature\Foundation;

use App\Support\SafeCache;
use Illuminate\Support\Facades\Cache;
use RuntimeException;
use Tests\TestCase;

class SafeCacheTest extends TestCase
{
    public function test_a_broken_cache_falls_back_to_the_authoritative_callback(): void
    {
        Cache::shouldReceive('remember')
            ->once()
            ->andThrow(new RuntimeException('cache unavailable'));

        $value = SafeCache::remember('invenos:test:key', 60, fn () => 'authoritative');

        $this->assertSame('authoritative', $value);
    }

    public function test_a_broken_forget_does_not_throw(): void
    {
        Cache::shouldReceive('forget')
            ->once()
            ->andThrow(new RuntimeException('cache unavailable'));

        SafeCache::forget('invenos:test:key');

        $this->addToAssertionCount(1);
    }
}
