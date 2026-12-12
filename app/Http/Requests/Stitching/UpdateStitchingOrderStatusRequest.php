<?php

namespace App\Http\Requests\Stitching;

use App\Domains\Stitching\Enums\ProductionStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStitchingOrderStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => [
                'required', 'string',
                Rule::in(array_values(array_filter(
                    ProductionStatus::values(),
                    fn (string $status) => $status !== ProductionStatus::Cancelled->value,
                ))),
            ],
            'notes' => ['nullable', 'string', 'max:2000'],
            'override' => ['nullable', 'boolean'],
        ];
    }
}
