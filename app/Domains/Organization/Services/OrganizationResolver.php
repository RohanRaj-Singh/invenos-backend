<?php

namespace App\Domains\Organization\Services;

use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class OrganizationResolver
{
    /** @var array<int, Collection> */
    private array $accessibleByUser = [];

    /** @var array<string, ?OrganizationRole> */
    private array $roles = [];

    /** Request-scoped memoization is cleared by the organization middleware. */
    public function flushMemo(): void
    {
        $this->accessibleByUser = [];
        $this->roles = [];
    }

    public function accessibleOrganizations(User $user): Collection
    {
        if (array_key_exists($user->id, $this->accessibleByUser)) {
            return $this->accessibleByUser[$user->id];
        }

        // One indexed join replaces the correlated EXISTS on organization_user.
        return $this->accessibleByUser[$user->id] = Organization::query()
            ->select('organizations.*')
            ->join('organization_user', function ($join) use ($user) {
                $join->on('organization_user.organization_id', '=', 'organizations.id')
                    ->where('organization_user.user_id', $user->id)
                    ->where('organization_user.status', 'active');
            })
            ->where('organizations.status', 'active')
            ->orderBy('organizations.name')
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
        $key = "{$user->id}:{$organization->id}";

        if (array_key_exists($key, $this->roles)) {
            return $this->roles[$key];
        }

        $role = DB::table('organization_user')
            ->where('organization_id', $organization->id)
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->value('role');

        return $this->roles[$key] = is_string($role) && $role !== ''
            ? OrganizationRole::tryFrom($role)
            : null;
    }
}
