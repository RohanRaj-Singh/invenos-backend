<?php

namespace App\Http\Requests\Stitching;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStitchingSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'settings' => ['required', 'array'],
            'settings.order_prefix' => ['nullable', 'string', 'max:10', 'regex:/^[A-Za-z0-9]+$/'],
            'settings.standard_working_days' => ['required', 'integer', 'min:1', 'max:90'],
            'settings.urgent_working_days' => ['required', 'integer', 'min:1', 'max:90'],
            'settings.working_days' => ['required', 'array', 'min:1'],
            'settings.working_days.*' => ['integer', 'between:1,7', 'distinct'],
            'settings.holidays' => ['nullable', 'array', 'max:366'],
            'settings.holidays.*' => ['date_format:Y-m-d', 'distinct'],
            'settings.default_terms' => ['nullable', 'string', 'max:5000'],
            'settings.default_unit' => ['required', 'string', Rule::in(config('stitching.measurement_units'))],
            'settings.default_stitching_charge' => ['nullable', 'numeric', 'min:0', 'max:'.(int) config('stitching.limits.max_amount', 99999999)],
        ];
    }
}
