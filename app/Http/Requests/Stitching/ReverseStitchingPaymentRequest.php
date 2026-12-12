<?php

namespace App\Http\Requests\Stitching;

use Illuminate\Foundation\Http\FormRequest;

class ReverseStitchingPaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'reason' => ['nullable', 'string', 'max:255'],
        ];
    }
}
