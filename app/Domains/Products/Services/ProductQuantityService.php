<?php

namespace App\Domains\Products\Services;

use App\Models\Product;
use Illuminate\Validation\ValidationException;

/**
 * Product-scoped unit options and normalization for quantity-entry surfaces.
 *
 * This is not a second unit system: it reads the product's base unit, its
 * existing selling_units rows, and ProductUnitService measurement options.
 */
class ProductQuantityService
{
    public function __construct(
        private readonly ProductUnitService $units,
    ) {}

    /**
     * @return array<int, array{
     *   unit_key: string,
     *   unit_id: string,
     *   unit_name: string,
     *   factor: float,
     *   kind: string,
     *   is_default: bool
     * }>
     */
    public function options(Product $product): array
    {
        $baseUnitId = $product->base_unit_id ?: 'piece';
        $options = [[
            'unit_key' => 'base',
            'unit_id' => $baseUnitId,
            'unit_name' => $this->units->resolveDisplayUnit($baseUnitId),
            'factor' => 1.0,
            'kind' => 'stock',
            'is_default' => true,
        ]];

        $sellingUnits = $product->relationLoaded('sellingUnits')
            ? $product->sellingUnits->sortBy([['is_default', 'desc'], ['id', 'asc']])
            : $product->sellingUnits()->orderByDesc('is_default')->orderBy('id')->get();

        foreach ($sellingUnits as $sellingUnit) {
            $factor = (float) $sellingUnit->quantity;
            if ($factor <= 0) {
                continue;
            }

            $unitId = $sellingUnit->unit_id ?: $baseUnitId;

            if (abs($factor - 1.0) < 0.0000001 && $unitId === $baseUnitId) {
                continue;
            }

            // A selling unit left over from a previous base unit (for example
            // Piece after switching the product to kg) is not a valid option.
            // Count units never convert into weight or volume.
            $compatible = $unitId === $baseUnitId
                || $this->units->conversionFactor($unitId, $baseUnitId) !== null;

            if (! $compatible) {
                continue;
            }

            $options[] = [
                'unit_key' => 'selling:' . $sellingUnit->id,
                'unit_id' => $unitId,
                'unit_name' => $sellingUnit->name ?: $this->units->resolveDisplayUnit($unitId),
                'factor' => $factor,
                'kind' => 'selling',
                'is_default' => (bool) $sellingUnit->is_default,
            ];
        }

        foreach ($this->units->getMeasurementOptions($baseUnitId) as $option) {
            $factor = (float) $option['factor'];
            if ($factor <= 0 || abs($factor - 1.0) < 0.0000001) {
                continue;
            }

            $options[] = [
                'unit_key' => 'measurement:' . $option['id'],
                'unit_id' => str_replace('__custom_', '', $option['id']),
                'unit_name' => $option['label'],
                'factor' => $factor,
                'kind' => 'measurement',
                'is_default' => false,
            ];
        }

        return $options;
    }

    public function option(Product $product, string $unitKey): ?array
    {
        foreach ($this->options($product) as $option) {
            if ($option['unit_key'] === $unitKey) {
                return $option;
            }
        }

        return null;
    }

    /**
     * Normalize entered quantity into the product's authoritative stock unit.
     *
     * @return array{
     *   entered_quantity: float,
     *   entered_unit_key: string,
     *   entered_unit_id: string,
     *   entered_unit_name: string,
     *   conversion_factor: float,
     *   stock_unit_id: string,
     *   stock_quantity: float
     * }
     */
    public function normalize(Product $product, float $enteredQuantity, ?string $unitKey = null): array
    {
        if (! is_finite($enteredQuantity) || $enteredQuantity <= 0) {
            throw ValidationException::withMessages([
                'quantity' => 'Quantity must be greater than zero.',
            ]);
        }

        $unitKey ??= 'base';
        $option = $this->option($product, $unitKey);

        if ($option === null) {
            throw ValidationException::withMessages([
                'unit_key' => 'The selected unit is not supported by this product.',
            ]);
        }

        // Stock quantities keep four decimals so sub-unit entries such as
        // 1 gram (0.001 kg) survive the conversion instead of rounding to zero.
        $enteredQuantity = round($enteredQuantity, 6);
        $stockQuantity = round($enteredQuantity * $option['factor'], 4);

        if ($stockQuantity <= 0) {
            throw ValidationException::withMessages([
                'quantity' => 'The converted stock quantity is zero. Enter a larger quantity.',
            ]);
        }

        return [
            'entered_quantity' => $enteredQuantity,
            'entered_unit_key' => $option['unit_key'],
            'entered_unit_id' => $option['unit_id'],
            'entered_unit_name' => $option['unit_name'],
            'conversion_factor' => round($option['factor'], 6),
            'stock_unit_id' => $product->base_unit_id ?: 'piece',
            'stock_quantity' => $stockQuantity,
        ];
    }
}
