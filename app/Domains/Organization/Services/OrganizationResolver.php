<?php

namespace App\Domains\Organization\Services;

use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class OrganizationResolver
{
    public function accessibleOrganizations(User $user): Collection
    {
        return Organization::query()
            ->where('status', 'active')
            ->whereHas('users', fn ($query) => $query
                ->whereKey($user->id)
                ->where('organization_user.status', 'active'))
            ->orderBy('name')
            ->get();
    }

    public function adminOrganizations(User $user): Collection
    {
        return $this->accessibleOrganizations($user)
            ->filter(fn (Organization $organization) => $this->roleFor($user, $organization)?->isAdmin() ?? false)
            ->values();
    }

    public function resolve(User $user, ?int $sessionOrganizationId, ?Collection $accessibleOrganizations = null): ?Organization
    {
        $accessibleOrganizations ??= $this->accessibleOrganizations($user);

        if ($sessionOrganizationId !== null) {
            $organization = $accessibleOrganizations->firstWhere('id', $sessionOrganizationId);

            if ($organization !== null) {
                return $organization;
            }
        }

        if ($accessibleOrganizations->count() === 1) {
            return $accessibleOrganizations->first();
        }

        return null;
    }

    public function roleFor(User $user, Organization $organization): ?OrganizationRole
    {
        $role = DB::table('organization_user')
            ->where('organization_id', $organization->id)
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->value('role');

        if (! is_string($role) || $role === '') {
            return null;
        }

        return OrganizationRole::tryFrom($role);
    }
}
