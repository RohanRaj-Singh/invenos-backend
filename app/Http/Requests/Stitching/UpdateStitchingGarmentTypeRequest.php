<?php

namespace App\Http\Requests\Stitching;

use App\Domains\Company\Services\CompanyScope;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStitchingGarmentTypeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $companyId = app(CompanyScope::class)->requireId();

        return [
            'name' => [
                'required', 'string', 'max:100',
                Rule::unique('stitching_garment_types', 'name')
                    ->where('company_id', $companyId)
                    ->ignore($this->route('garmentType')),
            ],
            'code' => ['nullable', 'string', 'max:30'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['nullable', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
        ];
    }
}
