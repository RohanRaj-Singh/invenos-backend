<?php

namespace App\Models\Concerns;

use App\Domains\Company\Services\CompanyScope;
use Illuminate\Database\Eloquent\Builder;

trait BelongsToCompany
{
    protected static function bootBelongsToCompany(): void
    {
        static::addGlobalScope('company', function (Builder $builder) {
            app(CompanyScope::class)->apply($builder, $builder->getModel()->getTable().'.company_id');
        });

        static::creating(function ($model) {
            if (empty($model->company_id)) {
                $companyId = app(CompanyScope::class)->id();

                if ($companyId !== null) {
                    $model->company_id = $companyId;
                }
            }
        });
    }

    public static function forCompany(int $companyId): Builder
    {
        return static::withoutGlobalScope('company')->where('company_id', $companyId);
    }

    public static function findForCompany(int $id, ?int $companyId = null)
    {
        $companyId ??= app(CompanyScope::class)->id();

        return $companyId === null
            ? static::query()->find($id)
            : static::forCompany($companyId)->find($id);
    }
}
