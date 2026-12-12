<?php

namespace App\Http\Requests\Stitching;

use App\Domains\Company\Services\CompanyScope;
use App\Domains\Stitching\Enums\Priority;
use Illuminate\Validation\Rule;

class StoreStitchingOrderRequest extends StitchingOrderRequest
{
    public function rules(): array
    {
        $companyId = app(CompanyScope::class)->requireId();
        $maxAmount = (int) config('stitching.limits.max_amount', 99999999);

        return array_merge($this->itemRules(), $this->amountRules(), [
            'customer_id' => [
                'required', 'integer',
                Rule::exists('contacts', 'id')->where('company_id', $companyId),
            ],
            'order_date' => ['required', 'date'],
            'priority' => ['required', 'string', Rule::in(Priority::values())],
            'expected_delivery_date' => ['nullable', 'date', 'after_or_equal:order_date', 'required_if:priority,custom'],
            'tailor_id' => ['nullable', 'integer', Rule::exists('users', 'id')],
            'advance_amount' => ['nullable', 'numeric', 'min:0', 'max:'.$maxAmount],
            'advance_method' => ['nullable', 'string', Rule::in(config('stitching.payment_methods')), 'required_with:advance_amount'],
            'advance_reference' => ['nullable', 'string', 'max:100'],
        ]);
    }
}
