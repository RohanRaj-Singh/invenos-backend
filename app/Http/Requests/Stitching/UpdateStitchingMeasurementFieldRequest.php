<?php

namespace App\Http\Requests\Stitching;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStitchingMeasurementFieldRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // The code is the field's stable identity and is immutable.
            'code' => ['prohibited'],
            'garment_type_id' => ['prohibited'],
            'label' => ['required', 'string', 'max:100'],
            'unit' => ['required', 'string', Rule::in(config('stitching.measurement_units'))],
            'help_text' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'is_required' => ['nullable', 'boolean'],
            'is_active' => ['nullable', 'boolean'],
        ];
    }
}
