<?php

namespace App\Domains\Company\Services;

use InvalidArgumentException;

/**
 * Business type registry.
 *
 * Business type selects a capability profile. It is not a permission and is
 * not a set of controller branches.
 */
class BusinessTypeRegistry
{
    public function default(): string
    {
        return (string) config('business_types.default', 'retail');
    }

    /**
     * @return array<string, array{label: string, profile: string, description: string}>
     */
    public function all(): array
    {
        return collect(config('business_types.types', []))
            ->map(fn (array $definition) => [
                'label' => $definition['label'] ?? $definition['profile'] ?? '',
                'profile' => $definition['profile'] ?? $this->default(),
                'description' => $definition['description'] ?? '',
            ])
            ->all();
    }

    /**
     * @return array<int, array{value: string, label: string, description: string}>
     */
    public function options(): array
    {
        return collect($this->all())
            ->map(fn (array $definition, string $value) => [
                'value' => $value,
                'label' => $definition['label'],
                'description' => $definition['description'],
            ])
            ->values()
            ->all();
    }

    public function exists(string $type): bool
    {
        return array_key_exists($type, $this->all());
    }

    public function label(string $type): string
    {
        return $this->all()[$type]['label'] ?? ucfirst($type);
    }

    public function profile(string $type): string
    {
        if (! $this->exists($type)) {
            throw new InvalidArgumentException("Unknown business type: {$type}");
        }

        return $this->all()[$type]['profile'];
    }
}
