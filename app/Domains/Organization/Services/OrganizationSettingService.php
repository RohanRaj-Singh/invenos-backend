<?php

namespace App\Domains\Organization\Services;

use App\Models\Organization;

class OrganizationSettingService
{
    public function defaults(): array
    {
        return [
            'currency' => 'PKR',
            'timezone' => 'Asia/Karachi',
            'date_format' => 'YYYY-MM-DD',
        ];
    }

    public function get(Organization $organization): array
    {
        return array_replace(
            $this->defaults(),
            is_array($organization->settings) ? $organization->settings : [],
        );
    }

    public function update(Organization $organization, array $settings): array
    {
        $settings = array_filter(
            $settings,
            fn ($value) => $value !== null && $value !== '',
        );

        $organization->settings = array_replace($this->get($organization), $settings);
        $organization->save();

        return $this->get($organization);
    }
}
