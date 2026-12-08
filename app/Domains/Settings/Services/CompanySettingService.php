<?php

namespace App\Domains\Settings\Services;

use App\Models\Company;
use App\Models\CompanySetting;
use App\Support\SafeCache;

class CompanySettingService
{
    /** @var array<int, array> */
    private array $memo = [];

    /** Request-scoped memoization is cleared by the company middleware. */
    public function flushMemo(): void
    {
        $this->memo = [];
    }

    public function defaults(): array
    {
        $defaults = app(SettingService::class)->defaults();
        unset($defaults['backup']);

        return $defaults;
    }

    public function get(Company $company): array
    {
        $companyId = (int) $company->id;

        if (array_key_exists($companyId, $this->memo)) {
            return $this->memo[$companyId];
        }

        $saved = SafeCache::remember(
            $this->cacheKey($companyId),
            3600,
            fn () => CompanySetting::forCompany($companyId)->first()?->values ?? [],
        );

        return $this->memo[$companyId] = $this->merge($this->defaults(), $saved);
    }

    public function update(Company $company, array $values): array
    {
        $settings = $this->get($company);

        foreach ($values as $group => $groupValues) {
            if (! is_array($groupValues) || ! array_key_exists($group, $settings)) {
                continue;
            }

            $settings[$group] = array_replace($settings[$group], $groupValues);
        }

        $setting = CompanySetting::forCompany($company->id)->first()
            ?? new CompanySetting(['company_id' => $company->id]);

        $setting->values = $settings;
        $setting->save();

        SafeCache::forget($this->cacheKey((int) $company->id));
        return $this->memo[(int) $company->id] = $settings;
    }

    private function cacheKey(int $companyId): string
    {
        return "invenos:company:{$companyId}:settings:v1";
    }

    private function merge(array $defaults, array $saved): array
    {
        foreach ($defaults as $group => $values) {
            $defaults[$group] = array_replace($values, is_array($saved[$group] ?? null) ? $saved[$group] : []);
        }

        return $defaults;
    }
}
