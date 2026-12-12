<?php

namespace App\Http\Requests\Stitching;

class UpdateStitchingOrderRequest extends StitchingOrderRequest
{
    public function rules(): array
    {
        return array_merge($this->itemRules(), $this->amountRules());
    }
}
