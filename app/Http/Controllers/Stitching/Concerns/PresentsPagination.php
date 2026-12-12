<?php

namespace App\Http\Controllers\Stitching\Concerns;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;

trait PresentsPagination
{
    /** @return array<string, int|null> */
    protected function paginationMeta(LengthAwarePaginator $paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
        ];
    }
}
