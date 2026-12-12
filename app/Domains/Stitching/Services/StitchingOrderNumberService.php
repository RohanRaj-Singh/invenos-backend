<?php

namespace App\Domains\Stitching\Services;

use App\Models\Company;
use App\Models\StitchingOrder;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class StitchingOrderNumberService
{
    public function __construct(
        private readonly StitchingSettingsService $settings,
    ) {}

    /**
     * Allocate the next order number.
     *
     * Must run inside the order's transaction: the company row is locked so
     * two counters cannot read the same maximum. The unique index on
     * (company_id, order_sequence) is the final backstop.
     *
     * @return array{number: string, sequence: int}
     */
    public function next(Company $company, CarbonImmutable $date): array
    {
        return DB::transaction(function () use ($company, $date) {
            Company::query()->whereKey($company->id)->lockForUpdate()->first();

            $sequence = (int) StitchingOrder::forCompany($company->id)->max('order_sequence') + 1;
            $prefix = $this->settings->orderPrefix($company);

            return [
                'number' => sprintf('%s-%s-%04d', $prefix, $date->format('ym'), $sequence),
                'sequence' => $sequence,
            ];
        });
    }
}
