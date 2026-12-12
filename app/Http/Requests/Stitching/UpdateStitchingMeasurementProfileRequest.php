<?php

namespace App\Http\Requests\Stitching;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStitchingMeasurementProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $maxMeasurement = (int) config('stitching.limits.max_measurement_value', 9999);

        return [
            // The garment type is immutable: measurement codes are defined by it.
            'garment_type_id' => ['prohibited'],
            'contact_id' => ['prohibited'],
            'name' => ['required', 'string', 'max:100'],
            'unit' => ['required', 'string', Rule::in(config('stitching.measurement_units'))],
            'measurements' => ['nullable', 'array', 'max:60'],
            'measurements.*' => ['nullable', 'numeric', 'min:0', 'max:'.$maxMeasurement],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
