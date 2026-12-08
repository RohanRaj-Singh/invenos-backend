<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Warehouse\Services\NotificationInboxService;
use App\Models\CompanyNotification;
use Illuminate\Support\Facades\DB;

class NotificationInboxCacheTest extends CompanyTestCase
{
    public function test_the_inbox_summary_is_cached_and_invalidated(): void
    {
        $organization = $this->organization('NTF');
        $company = $this->company($organization, 'NTFCO');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);

        CompanyNotification::create([
            'company_id' => $company->id,
            'user_id' => $user->id,
            'event_key' => 'test:notification:1',
            'type' => 'test',
            'title' => 'Hello',
            'body' => 'World',
            'url' => '/',
        ]);

        $service = app(NotificationInboxService::class);

        DB::flushQueryLog();
        DB::enableQueryLog();

        $service->forUser($user, $company);
        $afterFirst = $this->notificationQueries();

        $service->forUser($user, $company);
        $this->assertSame($afterFirst, $this->notificationQueries(), 'the second read comes from cache');

        NotificationInboxService::forget($user, $company);
        $service->forUser($user, $company);

        $this->assertGreaterThan($afterFirst, $this->notificationQueries(), 'invalidation forces a fresh read');
    }

    private function notificationQueries(): int
    {
        return collect(DB::getQueryLog())
            ->filter(fn (array $query) => str_contains($query['query'], 'company_notifications'))
            ->count();
    }
}
