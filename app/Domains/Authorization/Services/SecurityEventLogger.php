<?php

namespace App\Domains\Authorization\Services;

use App\Domains\Organization\OrganizationContext;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

/**
 * Security events that are worth keeping, without ever storing credentials.
 *
 * Successful identity events go to the existing audit table. Failed logins go
 * to the private application log: an attacker can generate many of them, and
 * they do not belong in a business audit trail.
 */
class SecurityEventLogger
{
    public function record(string $event, ?User $user, string $description): void
    {
        try {
            AuditLog::create([
                'user_id' => $user?->id,
                'organization_id' => app(OrganizationContext::class)->organizationId(),
                'event' => $event,
                'auditable_type' => User::class,
                'auditable_id' => $user?->id ?? 0,
                'description' => $description,
                'ip_address' => request()->ip(),
            ]);
        } catch (Throwable $exception) {
            report($exception);
        }
    }

    public function failedLogin(string $login, bool $lockedOut = false): void
    {
        Log::warning($lockedOut ? 'Login locked out.' : 'Failed login attempt.', [
            'login' => Str::limit($login, 100),
            'ip' => request()->ip(),
        ]);
    }
}
