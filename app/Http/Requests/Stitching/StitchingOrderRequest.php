<?php

namespace App\Http\Requests\Stitching;

use App\Domains\Company\Services\CompanyScope;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

abstract class StitchingOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    protected function itemRules(): array
    {
        $companyId = app(CompanyScope::class)->requireId();
        $maxItems = (int) config('stitching.limits.max_items', 20);
        $maxQuantity = (int) config('stitching.limits.max_quantity', 999);
        $maxAmount = (int) config('stitching.limits.max_amount', 99999999);
        $maxMeasurement = (int) config('stitching.limits.max_measurement_value', 9999);

        return [
            'items' => ['required', 'array', 'min:1', 'max:'.$maxItems],
            'items.*.garment_type_id' => [
                'required', 'integer',
                Rule::exists('stitching_garment_types', 'id')
                    ->where('company_id', $companyId)
                    ->where('is_active', true),
            ],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:'.$maxQuantity],
            'items.*.unit_price' => ['required', 'numeric', 'min:0', 'max:'.$maxAmount],
            'items.*.additional_charges' => ['nullable', 'numeric', 'min:0', 'max:'.$maxAmount],
            'items.*.discount_amount' => ['nullable', 'numeric', 'min:0', 'max:'.$maxAmount],
            'items.*.measurement_profile_id' => ['nullable', 'integer', 'min:1'],
            'items.*.measurements' => ['nullable', 'array', 'max:60'],
            'items.*.measurements.*.field_id' => ['required', 'integer', 'min:1'],
            'items.*.measurements.*.value' => ['nullable', 'numeric', 'min:0', 'max:'.$maxMeasurement],
            'items.*.fabric_description' => ['nullable', 'string', 'max:1000'],
            'items.*.design_notes' => ['nullable', 'string', 'max:1000'],
            'items.*.item_notes' => ['nullable', 'string', 'max:1000'],
            'items.*.save_profile_name' => ['nullable', 'string', 'max:100'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function amountRules(): array
    {
        $maxAmount = (int) config('stitching.limits.max_amount', 99999999);

        return [
            'stitching_charges_override' => ['nullable', 'numeric', 'min:0', 'max:'.$maxAmount],
            'additional_charges' => ['nullable', 'numeric', 'min:0', 'max:'.$maxAmount],
            'discount' => ['nullable', 'numeric', 'min:0', 'max:'.$maxAmount],
            'customer_instructions' => ['nullable', 'string', 'max:2000'],
            'internal_notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
