<?php

namespace App\Domains\Settings\Services;

use App\Models\Company;
use App\Models\CompanySetting;

class CompanySettingService
{
    public function defaults(): array
    {
        $defaults = app(SettingService::class)->defaults();
        unset($defaults['backup']);

        return $defaults;
    }

    public function get(Company $company): array
    {
        $saved = CompanySetting::forCompany($company->id)->first()?->values ?? [];

        return $this->merge($this->defaults(), $saved);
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

        return $settings;
    }

    private function merge(array $defaults, array $saved): array
    {
        foreach ($defaults as $group => $values) {
            $defaults[$group] = array_replace($values, is_array($saved[$group] ?? null) ? $saved[$group] : []);
        }

        return $defaults;
    }
}
