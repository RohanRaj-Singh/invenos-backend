<?php

namespace App\Domains\Company\Services;

use App\Models\Company;
use App\Models\CompanyCapability;
use App\Support\SafeCache;
use Illuminate\Support\Collection;

/**
 * Internal capability registry.
 *
 * Capabilities are feature availability, not permissions. Enabling one never
 * grants an employee access; authorization remains the permission layer.
 */
class CompanyCapabilityService
{
    private const CACHE_VERSION = 'v1';

    /** @var array<string, array{label: string, depends: string[]}>|null */
    private ?array $definitionsMemo = null;

    /** @var array<string, string[]> */
    private array $profileDefaultsMemo = [];

    /** @var array<int, Collection> */
    private array $overrideRowsByCompany = [];

    /** @var array<int, string[]> */
    private array $enabledByCompany = [];

    public function __construct(
        private readonly BusinessTypeRegistry $businessTypes,
    ) {}

    /** Request-scoped memoization is cleared by the company middleware. */
    public function flushMemo(): void
    {
        $this->overrideRowsByCompany = [];
        $this->enabledByCompany = [];
    }

    /**
     * @return array<string, array{label: string, depends: string[]}>
     */
    public function definitions(): array
    {
        return $this->definitionsMemo ??= collect(config('capabilities.capabilities', []))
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

        return $this->profileDefaultsMemo[$profile] ??= array_values(config("capabilities.profiles.{$profile}", []));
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

    /**
     * Whether a capability is effective for the company.
     *
     * Resolving the whole set once (and caching it) is cheaper than walking the
     * dependency graph with a query per capability.
     */
    public function isEnabled(Company $company, string $capability): bool
    {
        if (! $this->isDefined($capability)) {
            return false;
        }

        return in_array($capability, $this->enabled($company), true);
    }

    /**
     * Effective capability list after dependencies and company overrides.
     *
     * @return string[]
     */
    public function enabled(Company $company): array
    {
        $companyId = (int) $company->id;

        if (array_key_exists($companyId, $this->enabledByCompany)) {
            return $this->enabledByCompany[$companyId];
        }

        $key = $this->cacheKey($company);

        $enabled = SafeCache::remember(
            $key,
            3600,
            fn () => $this->computeEnabled($company),
        );

        return $this->enabledByCompany[$companyId] = $enabled;
    }

    /**
     * @return string[]
     */
    private function computeEnabled(Company $company): array
    {
        $definitions = $this->definitions();
        $rows = $this->overrideRows($company);
        $defaults = $this->profileDefaults($this->profileForCompany($company));
        $memo = [];

        $resolve = function (string $capability) use (&$resolve, &$memo, $definitions, $rows, $defaults): bool {
            if (array_key_exists($capability, $memo)) {
                return $memo[$capability];
            }

            // Cycle guard: a self-dependent capability resolves to false
            // instead of recursing forever.
            $memo[$capability] = false;
            $row = $rows->get($capability);
            $enabled = $row
                ? (bool) $row->enabled
                : in_array($capability, $defaults, true);

            if ($enabled) {
                foreach ($definitions[$capability]['depends'] ?? [] as $dependency) {
                    if (! $resolve($dependency)) {
                        $enabled = false;
                        break;
                    }
                }
            }

            return $memo[$capability] = $enabled;
        };

        return array_values(array_filter(
            array_keys($definitions),
            fn (string $capability) => $resolve($capability),
        ));
    }

    /**
     * @return Collection<int, CompanyCapability>
     */
    public function overrides(Company $company): Collection
    {
        return $this->overrideRows($company)->values();
    }

    /** @return Collection<string, CompanyCapability> */
    private function overrideRows(Company $company): Collection
    {
        return $this->overrideRowsByCompany[(int) $company->id] ??= CompanyCapability::where('company_id', $company->id)
            ->get()
            ->keyBy('capability');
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

        $result = CompanyCapability::updateOrCreate(
            ['company_id' => $company->id, 'capability' => $capability],
            ['enabled' => $enabled],
        );

        $this->flushCompany($company);

        return $result;
    }

    /** Invalidate both the request memo and the cross-request cache. */
    public function flushCompany(Company $company): void
    {
        unset(
            $this->overrideRowsByCompany[(int) $company->id],
            $this->enabledByCompany[(int) $company->id],
        );

        SafeCache::forget($this->cacheKey($company));
    }

    private function cacheKey(Company $company): string
    {
        return sprintf(
            'invenos:company:%d:capabilities:%s:%s',
            $company->id,
            $this->businessType($company),
            self::CACHE_VERSION,
        );
    }
}
