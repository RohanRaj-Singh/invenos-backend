<?php

namespace Tests\Feature\Foundation;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class IsolationCheckCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_isolation_check_passes_on_a_clean_database(): void
    {
        $this->artisan('invenos:isolation-check')
            ->assertExitCode(0);
    }

    public function test_cash_backfill_requires_company_for_execution(): void
    {
        $this->artisan('cash:backfill', ['--execute' => true])
            ->expectsOutput('--company= is required with --execute so every backfilled row has a company.')
            ->assertExitCode(1);
    }
}
