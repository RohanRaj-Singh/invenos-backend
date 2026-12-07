<?php

namespace App\Domains\Purchasing\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

class PurchaseCheckoutConflictException extends RuntimeException
{
    public function render(): JsonResponse
    {
        return response()->json([
            'message' => 'This purchase was already recorded with different contents. Refresh the bill and try again.',
        ], 409);
    }
}
