<?php

namespace App\Http\Requests\Stitching;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RecordStitchingPaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $maxAmount = (int) config('stitching.limits.max_amount', 99999999);

        return [
            'amount' => ['required', 'numeric', 'min:0.01', 'max:'.$maxAmount],
            'method' => ['required', 'string', Rule::in(config('stitching.payment_methods'))],
            'date' => ['nullable', 'date'],
            'reference' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'idempotency_key' => ['nullable', 'string', 'max:64'],
        ];
    }
}
