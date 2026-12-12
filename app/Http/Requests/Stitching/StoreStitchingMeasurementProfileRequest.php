<?php

namespace App\Http\Requests\Stitching;

use App\Domains\Company\Services\CompanyScope;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStitchingMeasurementProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $companyId = app(CompanyScope::class)->requireId();
        $maxMeasurement = (int) config('stitching.limits.max_measurement_value', 9999);

        return [
            'contact_id' => [
                'required', 'integer',
                Rule::exists('contacts', 'id')->where('company_id', $companyId),
            ],
            'garment_type_id' => [
                'required', 'integer',
                Rule::exists('stitching_garment_types', 'id')
                    ->where('company_id', $companyId)
                    ->where('is_active', true),
            ],
            'name' => ['required', 'string', 'max:100'],
            'unit' => ['required', 'string', Rule::in(config('stitching.measurement_units'))],
            'measurements' => ['nullable', 'array', 'max:60'],
            'measurements.*' => ['nullable', 'numeric', 'min:0', 'max:'.$maxMeasurement],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
