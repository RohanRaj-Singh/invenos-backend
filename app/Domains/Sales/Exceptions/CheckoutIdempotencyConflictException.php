<?php

namespace App\Domains\Sales\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

class CheckoutIdempotencyConflictException extends RuntimeException
{
    public function render(): JsonResponse
    {
        return response()->json([
            'message' => 'This checkout intent was already used with different cart contents. Refresh the sale and try again.',
        ], 409);
    }
}
