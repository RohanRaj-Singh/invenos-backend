<?php

namespace App\Domains\Organization\Services;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationMembershipStatus;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Mail\OrganizationInvitationMail;
use App\Models\Company;
use App\Models\Invitation;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrganizationInvitationService
{
    public function __construct(
        private readonly OrganizationResolver $organizations,
        private readonly OrganizationAuditService $audit,
    ) {}

    /**
     * @return array{0: Invitation, 1: string}
     */
    public function create(User $actor, Organization $organization, array $data): array
    {
        $this->assertCanManageInvitations($actor, $organization);

        $email = Str::lower(trim($data['email']));
        $role = OrganizationRole::from($data['role']);

        if ($role === OrganizationRole::Owner) {
            throw ValidationException::withMessages([
                'role' => 'Ownership must be transferred to an existing member. It cannot be invited.',
            ]);
        }

        $company = null;
        $companyRole = null;

        if (! empty($data['company_id'])) {
            $company = Company::query()
                ->whereKey($data['company_id'])
                ->where('organization_id', $organization->id)
                ->where('status', 'active')
                ->first();

            if ($company === null) {
                throw ValidationException::withMessages([
                    'company_id' => 'The selected company does not belong to this organization.',
                ]);
            }

            $companyRole = CompanyRole::tryFrom($data['company_role'] ?? '');

            if ($companyRole === null) {
                throw ValidationException::withMessages([
                    'company_role' => 'A valid company role is required when assigning company access.',
                ]);
            }
        }

        $existingUser = User::query()->where('email', $email)->first();

        if ($existingUser !== null && DB::table('organization_user')
            ->where('organization_id', $organization->id)
            ->where('user_id', $existingUser->id)
            ->where('status', OrganizationMembershipStatus::Active->value)
            ->exists()) {
            throw ValidationException::withMessages([
                'email' => 'This user is already an active member of the organization.',
            ]);
        }

        $pendingExists = Invitation::query()
            ->pending()
            ->where('organization_id', $organization->id)
            ->where('email', $email)
            ->exists();

        if ($pendingExists) {
            throw ValidationException::withMessages([
                'email' => 'A pending invitation already exists for this email.',
            ]);
        }

        $token = Str::random(60);
        $expiresAt = now()->addDays(7);

        $invitation = DB::transaction(function () use ($actor, $organization, $company, $companyRole, $email, $role, $token, $expiresAt) {
            $invitation = Invitation::create([
                'organization_id' => $organization->id,
                'company_id' => $company?->id,
                'email' => $email,
                'role' => $role->value,
                'company_role' => $companyRole?->value,
                'token_hash' => hash('sha256', $token),
                'invited_by_user_id' => $actor->id,
                'expires_at' => $expiresAt,
            ]);

            $this->audit->log(
                $actor,
                $organization,
                'organization.invitation_created',
                "Invitation created for '{$email}'.",
                $invitation,
            );

            return $invitation;
        });

        try {
            Mail::to($invitation->email)->send(new OrganizationInvitationMail($invitation->load('organization', 'company', 'invitedBy'), $token));
            $invitation->forceFill(['sent_at' => now()])->save();
        } catch (\Throwable $exception) {
            Log::warning('Organization invitation email could not be sent.', [
                'invitation_id' => $invitation->id,
                'error' => $exception->getMessage(),
            ]);
        }

        return [$invitation, $token];
    }

    public function revoke(User $actor, Organization $organization, Invitation $invitation): void
    {
        $this->assertCanManageInvitations($actor, $organization);

        abort_unless($invitation->organization_id === $organization->id, 404);

        if ($invitation->accepted_at !== null || $invitation->revoked_at !== null) {
            throw ValidationException::withMessages([
                'invitation' => 'This invitation can no longer be revoked.',
            ]);
        }

        $invitation->forceFill(['revoked_at' => now()])->save();

        $this->audit->log(
            $actor,
            $organization,
            'organization.invitation_revoked',
            "Invitation for '{$invitation->email}' revoked.",
            $invitation,
        );
    }

    public function findPendingByToken(string $token): Invitation
    {
        $invitation = Invitation::query()
            ->with(['organization', 'company', 'invitedBy'])
            ->where('token_hash', hash('sha256', $token))
            ->first();

        abort_if($invitation === null, 404, 'Invitation not found.');

        if ($invitation->organization === null || $invitation->organization->status !== 'active') {
            abort(410, 'This invitation is no longer available.');
        }

        if ($invitation->accepted_at !== null) {
            abort(410, 'This invitation has already been accepted.');
        }

        if ($invitation->revoked_at !== null) {
            abort(410, 'This invitation has been revoked.');
        }

        if ($invitation->expires_at === null || $invitation->expires_at->isPast()) {
            abort(410, 'This invitation has expired.');
        }

        if ($invitation->company !== null && $invitation->company->status !== 'active') {
            abort(410, 'The company for this invitation is no longer active.');
        }

        return $invitation;
    }

    public function accept(Invitation $invitation, User $user): User
    {
        if (Str::lower($user->email) !== Str::lower($invitation->email)) {
            throw ValidationException::withMessages([
                'email' => 'This invitation belongs to a different email address.',
            ]);
        }

        if (! $invitation->isPending()) {
            throw ValidationException::withMessages([
                'invitation' => 'This invitation is no longer valid.',
            ]);
        }

        DB::transaction(function () use ($invitation, $user) {
            $existingMembership = DB::table('organization_user')
                ->where('organization_id', $invitation->organization_id)
                ->where('user_id', $user->id)
                ->exists();

            $membership = [
                'role' => $invitation->role,
                'status' => OrganizationMembershipStatus::Active->value,
                'joined_at' => now(),
                'suspended_at' => null,
                'revoked_at' => null,
            ];

            if ($existingMembership) {
                DB::table('organization_user')
                    ->where('organization_id', $invitation->organization_id)
                    ->where('user_id', $user->id)
                    ->update($membership);
            } else {
                DB::table('organization_user')->insert([
                    'organization_id' => $invitation->organization_id,
                    'user_id' => $user->id,
                    'created_at' => now(),
                    'updated_at' => now(),
                    ...$membership,
                ]);
            }

            if ($invitation->company_id !== null && $invitation->company_role !== null) {
                $existingCompanyMembership = DB::table('company_user')
                    ->where('company_id', $invitation->company_id)
                    ->where('user_id', $user->id)
                    ->exists();

                if ($existingCompanyMembership) {
                    DB::table('company_user')
                        ->where('company_id', $invitation->company_id)
                        ->where('user_id', $user->id)
                        ->update(['role' => $invitation->company_role, 'updated_at' => now()]);
                } else {
                    DB::table('company_user')->insert([
                        'company_id' => $invitation->company_id,
                        'user_id' => $user->id,
                        'role' => $invitation->company_role,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }

            $invitation->forceFill([
                'accepted_at' => now(),
                'accepted_by_user_id' => $user->id,
            ])->save();

            $this->audit->log(
                $user,
                $invitation->organization,
                'organization.invitation_accepted',
                "Invitation for '{$invitation->email}' accepted.",
                $invitation,
            );
        });

        return $user;
    }

    private function assertCanManageInvitations(User $actor, Organization $organization): void
    {
        $role = $this->organizations->roleFor($actor, $organization);

        abort_unless($role?->isAdmin(), 403, 'You do not have organization invitation access.');
    }
}
