<?php

namespace Tests\Feature\Foundation;

use App\Models\AuditLog;
use App\Models\Sale;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuditOrganizationBackfillTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_backfills_organization_from_the_auditable_record(): void
    {
        $sale = Sale::create([
            'invoice_number' => 'AUDIT-BACKFILL-1',
            'date' => '2026-10-01',
            'created_by' => 'test',
        ]);

        $log = AuditLog::create([
            'event' => 'Sale.deleted',
            'auditable_type' => Sale::class,
            'auditable_id' => $sale->id,
            'description' => 'Sale deleted',
        ]);

        $this->artisan('audit:backfill-organization')
            ->assertExitCode(0);

        $this->assertSame(
            $sale->company->organization_id,
            $log->fresh()->organization_id,
        );
    }
}
