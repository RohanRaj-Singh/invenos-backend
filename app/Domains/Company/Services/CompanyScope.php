<?php

namespace App\Domains\Company\Services;

use App\Domains\Company\CompanyContext;
use App\Domains\Organization\OrganizationContext;
use Illuminate\Database\Eloquent\Builder;

class CompanyScope
{
    public function id(): ?int
    {
        return app(CompanyContext::class)->id();
    }

    public function organizationId(): ?int
    {
        return app(CompanyContext::class)->company()?->organization_id
            ?? app(OrganizationContext::class)->organizationId();
    }

    public function requireId(): int
    {
        $id = $this->id();

        abort_if($id === null, 403, 'No active company context.');

        return $id;
    }

    public function apply(Builder $query, string $column = 'company_id'): Builder
    {
        $id = $this->id();

        if ($id !== null) {
            return $query->where($column, $id);
        }

        return $this->allowsGlobalAccess() ? $query : $query->whereRaw('1 = 0');
    }

    public function applyOrganization(Builder $query, string $column = 'organization_id'): Builder
    {
        $organizationId = $this->organizationId();

        if ($organizationId !== null) {
            return $query->where($column, $organizationId);
        }

        return $this->allowsGlobalAccess() ? $query : $query->whereRaw('1 = 0');
    }

    public function find(string $modelClass, int $id)
    {
        $query = $modelClass::query();

        if (($companyId = $this->id()) !== null) {
            $query->where('company_id', $companyId);
        } elseif (! $this->allowsGlobalAccess()) {
            $query->whereRaw('1 = 0');
        }

        return $query->findOrFail($id);
    }

    /**
     * Company-required HTTP routes always have a context. Global access is
     * limited to platform/console areas that intentionally operate across
     * companies; any other unscoped operational query fails closed.
     */
    private function allowsGlobalAccess(): bool
    {
        if (app()->runningInConsole() || app()->runningUnitTests()) {
            return true;
        }

        $request = request();

        if ($request === null) {
            return true;
        }

        if ($request->routeIs(
            'workspace.*',
            'company.no-company',
            'company.switch',
            'organization.*',
            'platform.*',
            'settings.*',
            'utilities.*',
            'login',
            'password.*',
            'register',
            'invitations.*',
        )) {
            return true;
        }

        return $request->is(
            'workspace',
            'workspace/*',
            'no-company',
            'company/switch',
            'organization',
            'organization/*',
            'platform',
            'platform/*',
            'settings',
            'settings/*',
            'utilities',
            'utilities/*',
            'login',
            'register',
            'forgot-password',
            'reset-password/*',
            'invitations/*',
        );
    }
}
