<?php

namespace App\Services\Lifecycle;

use App\Domains\Company\CompanyContext;
use App\Domains\Organization\OrganizationContext;
use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Auth\User;
use Illuminate\Support\Str;

/**
 * The single audit writer.
 *
 * - log(): lifecycle/administrative events (what happened).
 * - logChange(): field-level changes (exactly what changed, old and new).
 *
 * Every entry carries the organization, the active company and a request
 * correlation id so one operation can be traced across rows.
 */
class AuditService
{
    public function log(
        User $user,
        string $event,
        Model $record,
        ?string $reason = null,
    ): AuditLog {
        return $this->write($user, $event, $record, null, $reason);
    }

    /**
     * @param  array<string, array{old: mixed, new: mixed}>  $changes
     */
    public function logChange(
        User $user,
        string $event,
        Model $record,
        array $changes,
        ?string $reason = null,
    ): AuditLog {
        $changes = array_filter(
            $changes,
            fn ($change) => $this->stringify($change['old'] ?? null) !== $this->stringify($change['new'] ?? null),
        );

        // Stored as JSON: enums/dates must become scalars first.
        $changes = array_map(fn ($change) => [
            'old' => $this->scalar($change['old'] ?? null),
            'new' => $this->scalar($change['new'] ?? null),
        ], $changes);

        return $this->write($user, $event, $record, $changes ?: null, $reason);
    }

    private function scalar(mixed $value): mixed
    {
        return match (true) {
            $value instanceof \BackedEnum => $value->value,
            $value instanceof \UnitEnum => $value->name,
            $value instanceof \DateTimeInterface => $value->format(DATE_ATOM),
            default => $value,
        };
    }

    private function stringify(mixed $value): string
    {
        $value = $this->scalar($value);

        return is_scalar($value) || $value === null ? (string) $value : (string) json_encode($value);
    }

    /**
     * @param  array<string, array{old: mixed, new: mixed}>|null  $changes
     */
    private function write(User $user, string $event, Model $record, ?array $changes, ?string $reason): AuditLog
    {
        return AuditLog::create([
            'user_id' => $user->id,
            'organization_id' => app(OrganizationContext::class)->organizationId()
                ?? app(CompanyContext::class)->company()?->organization_id,
            'company_id' => app(CompanyContext::class)->id(),
            'event' => $event,
            'auditable_type' => get_class($record),
            'auditable_id' => $record->getKey(),
            'description' => $this->buildDescription($event, $record),
            'changes' => $changes,
            'reason' => $reason,
            'request_id' => $this->requestId(),
            'ip_address' => request()->ip(),
        ]);
    }

    /** One id per request, shared by every row the request writes. */
    private function requestId(): ?string
    {
        if (! app()->bound('request')) {
            return null;
        }

        $request = request();
        $id = $request->attributes->get('audit_request_id');

        if ($id === null) {
            $id = (string) Str::uuid();
            $request->attributes->set('audit_request_id', $id);
        }

        return $id;
    }

    private function buildDescription(string $event, Model $record): string
    {
        $name = method_exists($record, 'getName') ? $record->getName() : ($record->name ?? $record->getKey());
        $type = class_basename($record);

        return match (true) {
            str_ends_with($event, '.archived') => "{$type} '{$name}' archived",
            str_ends_with($event, '.deleted') => "{$type} '{$name}' deleted",
            str_ends_with($event, '.restored') => "{$type} '{$name}' restored",
            str_ends_with($event, '.permanently_deleted') => "{$type} '{$name}' permanently deleted",
            default => "{$type} '{$name}' {$event}",
        };
    }
}
