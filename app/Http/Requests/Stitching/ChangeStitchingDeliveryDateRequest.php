<?php

namespace App\Http\Requests\Stitching;

use Illuminate\Foundation\Http\FormRequest;

class ChangeStitchingDeliveryDateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'expected_delivery_date' => ['required', 'date'],
            'reason' => ['required', 'string', 'max:255'],
        ];
    }
}
