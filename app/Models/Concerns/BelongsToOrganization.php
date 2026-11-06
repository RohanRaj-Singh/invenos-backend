<?php

namespace App\Models\Concerns;

use App\Domains\Company\Services\CompanyScope;
use Illuminate\Database\Eloquent\Builder;

trait BelongsToOrganization
{
    protected static function bootBelongsToOrganization(): void
    {
        static::addGlobalScope('organization', function (Builder $builder) {
            app(CompanyScope::class)->applyOrganization($builder);
        });

        static::creating(function ($model) {
            if (empty($model->organization_id)) {
                $organizationId = app(CompanyScope::class)->organizationId();

                if ($organizationId !== null) {
                    $model->organization_id = $organizationId;
                }
            }
        });
    }

    public static function forOrganization(int $organizationId): Builder
    {
        return static::withoutGlobalScope('organization')->where('organization_id', $organizationId);
    }

    public static function findForOrganization(int $id, ?int $organizationId = null)
    {
        $organizationId ??= app(CompanyScope::class)->organizationId();

        return $organizationId === null
            ? static::query()->find($id)
            : static::forOrganization($organizationId)->find($id);
    }
}
