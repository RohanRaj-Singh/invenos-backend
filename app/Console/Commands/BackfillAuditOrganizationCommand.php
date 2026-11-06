<?php

namespace App\Console\Commands;

use App\Models\AuditLog;
use App\Models\Backup;
use App\Models\Company;
use App\Models\Organization;
use App\Models\RestoreRun;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Relation;

class BackfillAuditOrganizationCommand extends Command
{
    protected $signature = 'audit:backfill-organization {--dry-run : Report what would be updated without writing}';

    protected $description = 'Infer organization_id for legacy audit rows from their auditable records';

    public function handle(): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $updated = 0;
        $fallback = 0;
        $unresolved = 0;
        $fallbackOrganizationId = $this->fallbackOrganizationId();

        AuditLog::query()
            ->whereNull('organization_id')
            ->where('auditable_id', '>', 0)
            ->orderBy('id')
            ->chunkById(200, function ($logs) use ($dryRun, $fallbackOrganizationId, &$updated, &$fallback, &$unresolved) {
                foreach ($logs as $log) {
                    $organizationId = $this->resolveOrganizationId($log);

                    if ($organizationId === null && $this->isOperationalType($log->auditable_type)) {
                        $organizationId = $fallbackOrganizationId;
                        $fallback++;
                    }

                    if ($organizationId === null) {
                        $unresolved++;
                        continue;
                    }

                    if (! $dryRun) {
                        AuditLog::whereKey($log->id)->update(['organization_id' => $organizationId]);
                    }

                    $updated++;
                }
            });

        $this->info(($dryRun ? 'DRY RUN — would backfill: ' : 'Backfilled: ') . $updated);
        $this->info('Fallback (deleted operational record): ' . $fallback);
        $this->info('Unresolved (platform/global): ' . $unresolved);

        return self::SUCCESS;
    }

    private function isOperationalType(string $type): bool
    {
        return ! in_array($type, [Backup::class, RestoreRun::class], true);
    }

    private function fallbackOrganizationId(): ?int
    {
        return Organization::query()->where('code', 'DEFAULT')->value('id')
            ?? Organization::query()->orderBy('id')->value('id');
    }

    private function resolveOrganizationId(AuditLog $log): ?int
    {
        $type = Relation::getMorphedModel($log->auditable_type) ?? $log->auditable_type;

        if (! is_string($type) || ! class_exists($type) || ! is_subclass_of($type, Model::class)) {
            return null;
        }

        /** @var Model|null $record */
        $record = method_exists($type, 'withTrashed')
            ? $type::withTrashed()->find($log->auditable_id)
            : $type::query()->find($log->auditable_id);

        if ($record === null) {
            return null;
        }

        if ($record instanceof Organization) {
            return $record->id;
        }

        if ($record instanceof Company) {
            return $record->organization_id;
        }

        $organizationId = $record->getAttribute('organization_id');
        if ($organizationId !== null) {
            return (int) $organizationId;
        }

        $companyId = $record->getAttribute('company_id');
        if ($companyId !== null) {
            return Company::withoutGlobalScopes()->find($companyId)?->organization_id;
        }

        return null;
    }
}
