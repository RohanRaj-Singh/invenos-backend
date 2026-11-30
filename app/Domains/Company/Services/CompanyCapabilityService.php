<?php

namespace App\Domains\Company\Services;

use App\Models\Company;
use App\Models\CompanyCapability;
use Illuminate\Support\Collection;

/**
 * Internal capability registry.
 *
 * Capabilities are feature availability, not permissions. Enabling one never
 * grants an employee access; authorization remains the permission layer.
 */
class CompanyCapabilityService
{
    public function __construct(
        private readonly BusinessTypeRegistry $businessTypes,
    ) {}

    /**
     * @return array<string, array{label: string, depends: string[]}>
     */
    public function definitions(): array
    {
        return collect(config('capabilities.capabilities', []))
            ->map(fn (array $definition) => [
                'label' => $definition['label'] ?? '',
                'depends' => array_values($definition['depends'] ?? []),
            ])
            ->all();
    }

    public function isDefined(string $capability): bool
    {
        return array_key_exists($capability, $this->definitions());
    }

    /**
     * @return string[]
     */
    public function profileDefaults(?string $profile = null): array
    {
        $profile ??= config('capabilities.default_profile', 'standard');

        return array_values(config("capabilities.profiles.{$profile}", []));
    }

    public function businessType(Company $company): string
    {
        $type = $company->business_type ?: $this->businessTypes->default();

        return $this->businessTypes->exists($type) ? $type : $this->businessTypes->default();
    }

    public function profileForCompany(Company $company): string
    {
        return $this->businessTypes->profile($this->businessType($company));
    }

    public function isEnabled(Company $company, string $capability): bool
    {
        if (! $this->isDefined($capability)) {
            return false;
        }

        $row = CompanyCapability::where('company_id', $company->id)
            ->where('capability', $capability)
            ->first();

        $enabled = $row
            ? (bool) $row->enabled
            : in_array($capability, $this->profileDefaults($this->profileForCompany($company)), true);

        if (! $enabled) {
            return false;
        }

        foreach ($this->definitions()[$capability]['depends'] as $dependency) {
            if (! $this->isEnabled($company, $dependency)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Effective capability list after dependencies and company overrides.
     *
     * @return string[]
     */
    public function enabled(Company $company): array
    {
        return collect(array_keys($this->definitions()))
            ->filter(fn (string $capability) => $this->isEnabled($company, $capability))
            ->values()
            ->all();
    }

    /**
     * @return Collection<int, CompanyCapability>
     */
    public function overrides(Company $company): Collection
    {
        return CompanyCapability::where('company_id', $company->id)->get();
    }

    public function setEnabled(Company $company, string $capability, bool $enabled): CompanyCapability
    {
        if (! $this->isDefined($capability)) {
            throw new \InvalidArgumentException("Unknown capability: {$capability}");
        }

        if ($enabled) {
            foreach ($this->definitions()[$capability]['depends'] as $dependency) {
                if (! $this->isEnabled($company, $dependency)) {
                    throw new \InvalidArgumentException(
                        "Capability {$capability} requires {$dependency} to be enabled."
                    );
                }
            }
        }

        return CompanyCapability::updateOrCreate(
            ['company_id' => $company->id, 'capability' => $capability],
            ['enabled' => $enabled],
        );
    }
}
