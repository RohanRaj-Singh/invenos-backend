<?php

namespace App\Domains\Organization\Services;

use App\Domains\Organization\Enums\OrganizationMembershipStatus;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrganizationMembershipService
{
    public function __construct(
        private readonly OrganizationAuditService $audit,
    ) {}

    public function members(Organization $organization): array
    {
        return $organization->users()
            ->orderBy('name')
            ->get()
            ->map(function (User $user) use ($organization) {
                $pivot = $user->pivot;

                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'username' => $user->username,
                    'email' => $user->email,
                    'role' => $pivot->role,
                    'status' => $pivot->status,
                    'joined_at' => $pivot->joined_at,
                    'suspended_at' => $pivot->suspended_at,
                    'revoked_at' => $pivot->revoked_at,
                    'last_login' => $user->last_login,
                    'companies' => DB::table('company_user')
                        ->join('companies', 'companies.id', '=', 'company_user.company_id')
                        ->where('companies.organization_id', $organization->id)
                        ->where('company_user.user_id', $user->id)
                        ->orderBy('companies.name')
                        ->get(['companies.id', 'companies.name', 'companies.code', 'company_user.role'])
                        ->map(fn ($company) => [
                            'id' => $company->id,
                            'name' => $company->name,
                            'code' => $company->code,
                            'role' => $company->role,
                        ])
                        ->values()
                        ->all(),
                ];
            })
            ->values()
            ->all();
    }

    public function update(
        User $actor,
        Organization $organization,
        User $target,
        ?OrganizationRole $role,
        ?OrganizationMembershipStatus $status,
    ): void {
        $actorMembership = $this->membership($organization, $actor);

        abort_unless(
            $actorMembership !== null
                && $actorMembership->pivot->status === OrganizationMembershipStatus::Active->value
                && OrganizationRole::tryFrom($actorMembership->pivot->role)?->isAdmin(),
            403,
        );

        $targetMembership = $this->membership($organization, $target);

        abort_unless($targetMembership !== null, 404);

        if ($actor->id === $target->id) {
            throw ValidationException::withMessages([
                'member' => 'You cannot change your own membership. Use ownership transfer for ownership changes.',
            ]);
        }

        $actorRole = OrganizationRole::from($actorMembership->pivot->role);
        $targetRole = OrganizationRole::from($targetMembership->pivot->role);
        $targetStatus = OrganizationMembershipStatus::from($targetMembership->pivot->status);

        if ($role === OrganizationRole::Owner) {
            abort_unless($actorRole === OrganizationRole::Owner, 403, 'Only the organization owner can assign ownership.');

            if ($status !== null && $status !== OrganizationMembershipStatus::Active) {
                throw ValidationException::withMessages([
                    'status' => 'The owner must be an active member.',
                ]);
            }

            $this->transferOwnership($actor, $organization, $target);

            return;
        }

        $updates = [];

        if ($role !== null) {
            if ($targetRole === OrganizationRole::Owner) {
                throw ValidationException::withMessages([
                    'role' => 'Use ownership transfer to change the owner role.',
                ]);
            }

            if ($role === OrganizationRole::Member
                && in_array($targetRole, [OrganizationRole::Owner, OrganizationRole::Admin], true)
                && $this->activeAdminCount($organization) <= 1) {
                throw ValidationException::withMessages([
                    'role' => 'An organization must retain at least one active owner or administrator.',
                ]);
            }

            $updates['role'] = $role->value;
        }

        if ($status !== null) {
            if ($targetRole === OrganizationRole::Owner) {
                throw ValidationException::withMessages([
                    'status' => 'Transfer ownership before changing the owner membership status.',
                ]);
            }

            if ($status !== OrganizationMembershipStatus::Active
                && in_array($targetRole, [OrganizationRole::Owner, OrganizationRole::Admin], true)
                && $this->activeAdminCount($organization) <= 1) {
                throw ValidationException::withMessages([
                    'status' => 'An organization must retain at least one active owner or administrator.',
                ]);
            }

            $updates['status'] = $status->value;
            $updates['suspended_at'] = $status === OrganizationMembershipStatus::Suspended ? now() : null;
            $updates['revoked_at'] = $status === OrganizationMembershipStatus::Revoked ? now() : null;
        }

        if ($updates === []) {
            throw ValidationException::withMessages([
                'member' => 'No membership change was provided.',
            ]);
        }

        DB::transaction(function () use ($organization, $target, $updates, $actor, $targetStatus) {
            $organization->users()->updateExistingPivot($target->id, $updates);

            $this->audit->log(
                $actor,
                $organization,
                'organization.member_updated',
                "Membership for '{$target->name}' updated.",
                $target,
                "Previous status: {$targetStatus->value}",
            );
        });
    }

    public function transferOwnership(User $actor, Organization $organization, User $target): void
    {
        $actorMembership = $this->membership($organization, $actor);

        abort_unless(
            $actorMembership !== null
                && $actorMembership->pivot->status === OrganizationMembershipStatus::Active->value
                && OrganizationRole::tryFrom($actorMembership->pivot->role) === OrganizationRole::Owner,
            403,
            'Only the active organization owner can transfer ownership.',
        );

        $targetMembership = $this->membership($organization, $target);

        abort_unless($targetMembership !== null, 404);

        if ($actor->id === $target->id) {
            throw ValidationException::withMessages([
                'user_id' => 'Ownership must be transferred to another member.',
            ]);
        }

        if ($targetMembership->pivot->status !== OrganizationMembershipStatus::Active->value) {
            throw ValidationException::withMessages([
                'user_id' => 'Ownership can only be transferred to an active member.',
            ]);
        }

        DB::transaction(function () use ($organization, $actor, $target) {
            $organization->users()->updateExistingPivot($actor->id, [
                'role' => OrganizationRole::Admin->value,
            ]);
            $organization->users()->updateExistingPivot($target->id, [
                'role' => OrganizationRole::Owner->value,
                'status' => OrganizationMembershipStatus::Active->value,
                'suspended_at' => null,
                'revoked_at' => null,
            ]);

            $this->audit->log(
                $actor,
                $organization,
                'organization.owner_transferred',
                "Ownership transferred from '{$actor->name}' to '{$target->name}'.",
                $target,
            );
        });
    }

    private function membership(Organization $organization, User $user)
    {
        return $organization->users()->whereKey($user->id)->first();
    }

    private function activeAdminCount(Organization $organization): int
    {
        return $organization->users()
            ->wherePivotIn('role', [OrganizationRole::Owner->value, OrganizationRole::Admin->value])
            ->wherePivot('status', OrganizationMembershipStatus::Active->value)
            ->count();
    }
}
