<?php

namespace App\Domains\Organization\Services;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationMembershipStatus;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Company;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class UserProvisioningService
{
    public function __construct(
        private readonly OrganizationAuditService $audit,
    ) {}

    /**
     * Provision an internally managed user with organization and optional
     * per-company access. Returns the one-time password for the caller to show.
     *
     * @param  array<int, array{id: int|string, role: string}>  $companies
     * @return array{user: User, password: string}
     */
    public function provisionOrganizationUser(
        User $actor,
        Organization $organization,
        array $data,
        array $companies = [],
    ): array {
        $this->assertOrganizationAdmin($actor, $organization);

        $assignments = [];

        foreach ($companies as $assignment) {
            $company = Company::query()
                ->whereKey($assignment['id'])
                ->where('organization_id', $organization->id)
                ->first();

            if ($company === null) {
                throw ValidationException::withMessages([
                    'companies' => 'A selected company does not belong to this organization.',
                ]);
            }

            $role = CompanyRole::tryFrom((string) ($assignment['role'] ?? ''));

            if ($role === null || ! in_array($role, CompanyRole::assignable(), true)) {
                throw ValidationException::withMessages([
                    'companies' => 'A valid company role is required for each selected company.',
                ]);
            }

            $assignments[$company->id] = $role->value;
        }

        return $this->createUser($actor, $organization, $data, $assignments);
    }

    /**
     * Company administrators can provision a user into their company without
     * needing organization administration. The account is still linked to the
     * owning organization using the existing membership pivot.
     *
     * @return array{user: User, password: string}
     */
    public function provisionCompanyEmployee(User $actor, Company $company, array $data): array
    {
        $membership = DB::table('company_user')
            ->where('company_id', $company->id)
            ->where('user_id', $actor->id)
            ->first();

        abort_unless(
            $membership !== null
                && in_array($membership->role, [CompanyRole::Admin->value, CompanyRole::Manager->value], true)
                && ($membership->status ?? 'active') === 'active',
            403,
            'You do not have employee management access for this company.',
        );

        $organization = $company->organization;
        abort_unless($organization !== null, 404);

        $companyRole = CompanyRole::tryFrom((string) ($data['company_role'] ?? $data['role'] ?? ''));

        if ($companyRole === null || ! in_array($companyRole, CompanyRole::assignable(), true)) {
            throw ValidationException::withMessages([
                'role' => 'A valid company role is required.',
            ]);
        }

        $data['role'] = OrganizationRole::Member->value;

        return $this->createUser(
            $actor,
            $organization,
            $data,
            [$company->id => $companyRole->value],
        );
    }

    private function createUser(
        User $actor,
        Organization $organization,
        array $data,
        array $companyAssignments,
    ): array {
        $email = Str::lower(trim($data['email']));
        $role = OrganizationRole::from($data['role']);

        if ($role === OrganizationRole::Owner) {
            throw ValidationException::withMessages([
                'role' => 'Ownership must be transferred to an existing member.',
            ]);
        }

        $password = Str::password(16);

        $user = DB::transaction(function () use ($actor, $organization, $data, $companyAssignments, $email, $role, $password) {
            $user = User::create([
                'name' => trim($data['name']),
                'username' => $this->username($data['username'] ?? null, $data['name'], $email),
                'email' => $email,
                'password' => Hash::make($password),
                'role' => 'salesman',
                'active' => true,
            ]);

            $organization->users()->attach($user->id, [
                'role' => $role->value,
                'status' => OrganizationMembershipStatus::Active->value,
                'joined_at' => now(),
            ]);

            foreach ($companyAssignments as $companyId => $companyRole) {
                Company::query()
                    ->whereKey($companyId)
                    ->where('organization_id', $organization->id)
                    ->firstOrFail()
                    ->users()
                    ->syncWithoutDetaching([
                        $user->id => [
                            'role' => $companyRole,
                            'status' => 'active',
                            'joined_at' => now(),
                        ],
                    ]);
            }

            $this->audit->log(
                $actor,
                $organization,
                'organization.user_created',
                "Internal account created for '{$user->name}' ({$user->email}).",
                $user,
            );

            return $user;
        });

        return ['user' => $user, 'password' => $password];
    }

    private function username(?string $requested, string $name, string $email): string
    {
        $base = Str::slug($requested ?: Str::before($email, '@'), '.')
            ?: Str::slug($name, '.')
            ?: 'user';
        $base = substr($base, 0, 90);
        $username = $base;
        $suffix = 2;

        while (User::withTrashed()->where('username', $username)->exists()) {
            $username = $base.'-'.$suffix++;
        }

        return $username;
    }

    private function assertOrganizationAdmin(User $actor, Organization $organization): void
    {
        $membership = DB::table('organization_user')
            ->where('organization_id', $organization->id)
            ->where('user_id', $actor->id)
            ->first();

        abort_unless(
            $membership !== null
                && ($membership->status ?? 'active') === OrganizationMembershipStatus::Active->value
                && in_array($membership->role, [OrganizationRole::Owner->value, OrganizationRole::Admin->value], true),
            403,
            'You do not have organization member management access.',
        );
    }
}
