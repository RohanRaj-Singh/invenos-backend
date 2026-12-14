<?php

namespace App\Domains\Reports\DTOs;

use App\Domains\Reports\Support\DateRangeResolver;
use Illuminate\Http\Request;

class ReportFilters
{
    public function __construct(
        public readonly ?string $dateFrom = null,
        public readonly ?string $dateTo = null,
        public readonly string $preset = DateRangeResolver::DEFAULT,
        public readonly ?int $contactId = null,
        public readonly ?int $productId = null,
        public readonly ?int $categoryId = null,
        public readonly ?string $type = null,
        public readonly ?string $status = null,
        public readonly ?string $search = null,
        public readonly int $perPage = 0,
        public readonly ?int $page = null,
        public readonly string $sortBy = 'date',
        public readonly string $sortDir = 'desc',
        public readonly ?int $salesmanId = null,
        public readonly ?int $cashierId = null,
        public readonly ?string $createdBy = null,
        public readonly ?int $userId = null,
    ) {}

    public static function fromRequest(Request $request): self
    {
        $string = static function (Request $request, string $key): ?string {
            $value = $request->get($key);
            return is_string($value) && $value !== '' ? $value : null;
        };

        $range = DateRangeResolver::resolve(
            $string($request, 'preset'),
            $string($request, 'date_from') ?: $string($request, 'from'),
            $string($request, 'date_to') ?: $string($request, 'to'),
        );

        // Sort input reaches raw orderBy() calls. Keep it to a safe identifier
        // and a known direction so a crafted query cannot throw (or inject).
        $sortBy = $string($request, 'sort_by') ?? 'date';
        if (! preg_match('/^[a-z_]+$/', $sortBy)) {
            $sortBy = 'date';
        }
        $sortDir = strtolower($string($request, 'sort_dir') ?? 'desc') === 'asc' ? 'asc' : 'desc';

        return new self(
            dateFrom: $range['from'],
            dateTo: $range['to'],
            preset: $range['preset'],
            contactId: $request->integer('contact_id', 0) ?: ($request->integer('customer_id', 0) ?: ($request->integer('supplier_id', 0) ?: null)),
            productId: $request->integer('product_id', 0) ?: null,
            categoryId: $request->integer('category_id', 0) ?: null,
            type: $string($request, 'type'),
            status: $string($request, 'status'),
            search: $string($request, 'search'),
            perPage: $request->has('per_page') ? max(0, $request->integer('per_page')) : 0,
            page: $request->integer('page', 0) ?: null,
            sortBy: $sortBy,
            sortDir: $sortDir,
            salesmanId: $request->integer('salesman_id', 0) ?: null,
            cashierId: $request->integer('cashier_id', 0) ?: null,
            createdBy: $request->filled('created_by') ? (string) $request->get('created_by') : null,
            userId: $request->integer('user_id', 0) ?: null,
        );
    }

    public function toArray(): array
    {
        return [
            'date_from' => $this->dateFrom,
            'date_to' => $this->dateTo,
            'preset' => $this->preset,
            'contact_id' => $this->contactId,
            'product_id' => $this->productId,
            'category_id' => $this->categoryId,
            'type' => $this->type,
            'status' => $this->status,
            'search' => $this->search,
            'per_page' => $this->perPage,
            'page' => $this->page,
            'sort_by' => $this->sortBy,
            'sort_dir' => $this->sortDir,
            'salesman_id' => $this->salesmanId,
            'cashier_id' => $this->cashierId,
            'created_by' => $this->createdBy,
            'user_id' => $this->userId,
        ];
    }
}
