<?php

namespace Tests\Feature\Settings;

use App\Domains\Settings\Services\CompanySettingService;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

class CompanySettingCacheTest extends CompanyTestCase
{
    public function test_settings_are_memoized_cached_and_isolated_per_company(): void
    {
        $organization = $this->organization('SET');
        $companyA = $this->company($organization, 'SETA');
        $companyB = $this->company($organization, 'SETB');

        $service = app(CompanySettingService::class);

        DB::flushQueryLog();
        DB::enableQueryLog();

        $service->get($companyA);
        $service->get($companyA);
        $this->assertSame(1, $this->settingQueries(), 'the second read is memoized');

        // A new request loses the memo but should hit the shared cache.
        $service->flushMemo();
        $service->get($companyA);
        $this->assertSame(1, $this->settingQueries(), 'the cache hit does not touch the database');

        $service->update($companyA, ['business' => ['business_name' => 'Company A Updated']]);

        DB::flushQueryLog();
        $service->flushMemo();
        $updated = $service->get($companyA);

        $this->assertSame('Company A Updated', $updated['business']['business_name']);
        $this->assertSame(1, $this->settingQueries(), 'an update invalidates the cached row');

        $other = $service->get($companyB);
        $this->assertNotSame('Company A Updated', $other['business']['business_name'], 'company B is isolated');
    }

    private function settingQueries(): int
    {
        return collect(DB::getQueryLog())
            ->filter(fn (array $query) => str_starts_with(strtolower(ltrim($query['query'])), 'select')
                && str_contains($query['query'], 'company_settings'))
            ->count();
    }
}
