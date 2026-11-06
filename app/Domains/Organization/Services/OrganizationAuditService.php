<?php

namespace App\Domains\Organization\Services;

use App\Models\AuditLog;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class OrganizationAuditService
{
    public function log(
        User $user,
        Organization $organization,
        string $event,
        string $description,
        ?Model $auditable = null,
        ?string $reason = null,
    ): AuditLog {
        $auditable ??= $organization;

        return AuditLog::create([
            'user_id' => $user->id,
            'organization_id' => $organization->id,
            'event' => $event,
            'auditable_type' => get_class($auditable),
            'auditable_id' => $auditable->getKey(),
            'description' => $description,
            'reason' => $reason,
            'ip_address' => request()->ip(),
        ]);
    }
}
