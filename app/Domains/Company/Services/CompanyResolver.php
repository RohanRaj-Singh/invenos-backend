<?php

namespace App\Domains\Company\Services;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Company;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class CompanyResolver
{
    public function accessibleCompanies(User $user): Collection
    {
        return Company::query()
            ->with('organization')
            ->where('status', 'active')
            ->whereHas('organization', fn ($query) => $query->where('status', 'active'))
            ->whereHas('users', fn ($query) => $query
                ->whereKey($user->id)
                ->where('company_user.status', 'active'))
            ->whereHas('organization.users', fn ($query) => $query
                ->whereKey($user->id)
                ->where('organization_user.status', 'active'))
            ->orderBy('organization_id')
            ->orderBy('id')
            ->get();
    }

    /**
     * Raw company membership row (role, status, overrides, limits).
     */
    public function membershipFor(User $user, Company $company): ?object
    {
        return DB::table('company_user')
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
        $role = DB::table('company_user')
            ->where('company_id', $company->id)
            ->where('user_id', $user->id)
            ->value('role');

        if (! is_string($role) || $role === '') {
            return null;
        }

        return CompanyRole::tryFrom($role);
    }
}
