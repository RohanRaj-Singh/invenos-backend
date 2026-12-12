<?php

namespace App\Domains\Stitching\Services;

use App\Domains\Settings\Services\CompanySettingService;
use App\Domains\Stitching\Support\Money;
use App\Models\Company;
use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;

class StitchingSettingsService
{
    public function __construct(
        private readonly CompanySettingService $settings,
    ) {}

    /** @return array<string, mixed> */
    public function all(Company $company): array
    {
        return $this->settings->get($company)['stitching'] ?? [];
    }

    public function orderPrefix(Company $company): string
    {
        $prefix = strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', (string) ($this->all($company)['order_prefix'] ?? 'ST')));

        return $prefix !== '' ? substr($prefix, 0, 8) : 'ST';
    }

    public function standardWorkingDays(Company $company): int
    {
        return max(1, (int) ($this->all($company)['standard_working_days'] ?? 5));
    }

    public function urgentWorkingDays(Company $company): int
    {
        return max(1, (int) ($this->all($company)['urgent_working_days'] ?? 2));
    }

    /** @return int[] */
    public function workingDays(Company $company): array
    {
        $days = array_values(array_unique(array_filter(
            array_map('intval', (array) ($this->all($company)['working_days'] ?? [1, 2, 3, 4, 5, 6])),
            fn (int $day) => $day >= 1 && $day <= 7,
        )));

        return $days !== [] ? $days : [1, 2, 3, 4, 5, 6];
    }

    /** @return string[] */
    public function holidays(Company $company): array
    {
        return array_values(array_unique(array_filter(array_map(
            'strval',
            (array) ($this->all($company)['holidays'] ?? []),
        ))));
    }

    public function defaultTerms(Company $company): string
    {
        return trim((string) ($this->all($company)['default_terms'] ?? ''));
    }

    public function defaultUnit(Company $company): string
    {
        $unit = (string) ($this->all($company)['default_unit'] ?? 'in');

        return in_array($unit, config('stitching.measurement_units', []), true) ? $unit : 'in';
    }

    public function defaultStitchingCharge(Company $company): string
    {
        return Money::of(
            (string) ($this->all($company)['default_stitching_charge'] ?? 0),
        );
    }

    /**
     * @param  array<string, mixed>  $values
     * @return array<string, mixed>
     */
    public function update(Company $company, array $values): array
    {
        $clean = [];

        if (array_key_exists('order_prefix', $values)) {
            $clean['order_prefix'] = $this->orderPrefixFrom((string) $values['order_prefix']);
        }

        foreach (['standard_working_days', 'urgent_working_days'] as $key) {
            if (array_key_exists($key, $values)) {
                $clean[$key] = max(1, min(90, (int) $values[$key]));
            }
        }

        if (array_key_exists('working_days', $values)) {
            $days = array_values(array_unique(array_filter(
                array_map('intval', (array) $values['working_days']),
                fn (int $day) => $day >= 1 && $day <= 7,
            )));

            if ($days === []) {
                throw ValidationException::withMessages([
                    'settings.working_days' => 'At least one working day is required.',
                ]);
            }

            sort($days);
            $clean['working_days'] = $days;
        }

        if (array_key_exists('holidays', $values)) {
            $clean['holidays'] = array_values(array_unique(array_map(
                fn ($holiday) => CarbonImmutable::parse((string) $holiday)->toDateString(),
                (array) $values['holidays'],
            )));
        }

        if (array_key_exists('default_terms', $values)) {
            $clean['default_terms'] = trim((string) $values['default_terms']);
        }

        if (array_key_exists('default_unit', $values)) {
            $unit = (string) $values['default_unit'];

            if (! in_array($unit, config('stitching.measurement_units', []), true)) {
                throw ValidationException::withMessages([
                    'settings.default_unit' => 'Unknown measurement unit.',
                ]);
            }

            $clean['default_unit'] = $unit;
        }

        if (array_key_exists('default_stitching_charge', $values)) {
            $charge = Money::of((string) $values['default_stitching_charge']);

            if (Money::isNegative($charge)) {
                throw ValidationException::withMessages([
                    'settings.default_stitching_charge' => 'The default charge cannot be negative.',
                ]);
            }

            $clean['default_stitching_charge'] = $charge;
        }

        $this->settings->update($company, ['stitching' => $clean]);

        return $this->all($company);
    }

    private function orderPrefixFrom(string $value): string
    {
        $prefix = strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', $value));

        return $prefix !== '' ? substr($prefix, 0, 8) : 'ST';
    }
}
