<?php

namespace App\Domains\Company\Services;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Company;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class CompanyResolver
{
    /** @var array<int, Collection> */
    private array $accessibleByUser = [];

    /** @var array<string, ?object> */
    private array $memberships = [];

    /** @var array<string, ?CompanyRole> */
    private array $roles = [];

    /** Request-scoped memoization is cleared by the company middleware. */
    public function flushMemo(): void
    {
        $this->accessibleByUser = [];
        $this->memberships = [];
        $this->roles = [];
    }

    public function accessibleCompanies(User $user): Collection
    {
        if (array_key_exists($user->id, $this->accessibleByUser)) {
            return $this->accessibleByUser[$user->id];
        }

        // Joins rather than three correlated EXISTS subqueries: the membership
        // pivots are uniquely indexed, so this returns the same companies with
        // one access path instead of three semi-joins.
        return $this->accessibleByUser[$user->id] = Company::query()
            ->select('companies.*')
            ->with('organization')
            ->join('organizations', 'organizations.id', '=', 'companies.organization_id')
            ->join('company_user', function ($join) use ($user) {
                $join->on('company_user.company_id', '=', 'companies.id')
                    ->where('company_user.user_id', $user->id)
                    ->where('company_user.status', 'active');
            })
            ->join('organization_user', function ($join) use ($user) {
                $join->on('organization_user.organization_id', '=', 'organizations.id')
                    ->where('organization_user.user_id', $user->id)
                    ->where('organization_user.status', 'active');
            })
            ->where('companies.status', 'active')
            ->where('organizations.status', 'active')
            ->whereNull('organizations.deleted_at')
            ->orderBy('companies.organization_id')
            ->orderBy('companies.id')
            ->get();
    }

    /**
     * Raw company membership row (role, status, overrides, limits).
     */
    public function membershipFor(User $user, Company $company): ?object
    {
        $key = "{$user->id}:{$company->id}";

        if (array_key_exists($key, $this->memberships)) {
            return $this->memberships[$key];
        }

        return $this->memberships[$key] = DB::table('company_user')
            ->where('company_id', $company->id)
            ->where('user_id', $user->id)
            ->first();
    }

    public function resolve(User $user, ?int $sessionCompanyId, ?Collection $accessibleCompanies = null): ?Company
    {
        $accessibleCompanies ??= $this->accessibleCompanies($user);

        if ($sessionCompanyId !== null) {
            $company = $accessibleCompanies->firstWhere('id', $sessionCompanyId);

            if ($company !== null) {
                return $company;
            }
        }

        return $accessibleCompanies->first();
    }

    public function roleFor(User $user, Company $company): ?CompanyRole
    {
        $key = "{$user->id}:{$company->id}";

        if (array_key_exists($key, $this->roles)) {
            return $this->roles[$key];
        }

        $role = $this->membershipFor($user, $company)?->role;

        return $this->roles[$key] = is_string($role) && $role !== ''
            ? CompanyRole::tryFrom($role)
            : null;
    }
}
