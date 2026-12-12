<?php

namespace App\Http\Requests\Stitching;

use App\Domains\Company\Services\CompanyScope;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStitchingMeasurementFieldRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge(['garment_type_id' => $this->route('garmentType')]);
    }

    public function rules(): array
    {
        $companyId = app(CompanyScope::class)->requireId();

        return [
            'garment_type_id' => [
                'required', 'integer',
                Rule::exists('stitching_garment_types', 'id')->where('company_id', $companyId),
            ],
            'code' => [
                'required', 'string', 'max:40', 'regex:/^[a-z0-9_]+$/',
                Rule::unique('stitching_measurement_fields', 'code')
                    ->where('garment_type_id', $this->input('garment_type_id')),
            ],
            'label' => ['required', 'string', 'max:100'],
            'unit' => ['required', 'string', Rule::in(config('stitching.measurement_units'))],
            'help_text' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'is_required' => ['nullable', 'boolean'],
            'is_active' => ['nullable', 'boolean'],
        ];
    }
}
