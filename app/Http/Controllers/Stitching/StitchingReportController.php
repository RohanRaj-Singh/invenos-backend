<?php

namespace App\Http\Controllers\Stitching;

use App\Domains\Company\CompanyContext;
use App\Domains\Reports\Services\ExportService;
use App\Domains\Stitching\Enums\PaymentStatus;
use App\Domains\Stitching\Enums\ProductionStatus;
use App\Domains\Stitching\Services\StitchingReportService;
use App\Http\Controllers\Controller;
use App\Models\StitchingGarmentType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StitchingReportController extends Controller
{
    public function __construct(
        private readonly CompanyContext $context,
        private readonly StitchingReportService $reports,
    ) {}

    public function index(Request $request): Response
    {
        $company = $this->context->requireCompany();
        $filters = $this->filters($request);

        return Inertia::render('stitching/Reports', [
            'operational' => $this->reports->operational($company, $filters),
            'financial' => $this->reports->financial($company, $filters),
            'filters' => $filters,
            'statuses' => ProductionStatus::options(),
            'paymentStatuses' => PaymentStatus::options(),
            'tailors' => $company->users()
                ->wherePivot('status', 'active')
                ->orderBy('name')
                ->get(['users.id', 'users.name'])
                ->map(fn ($user) => ['id' => $user->id, 'name' => $user->name])
                ->values()
                ->all(),
            'garmentTypes' => StitchingGarmentType::query()
                ->orderBy('name')
                ->get(['id', 'name'])
                ->toArray(),
        ]);
    }

    public function export(Request $request)
    {
        $rows = $this->reports->reportOrders(
            $this->context->requireCompany(),
            $this->filters($request),
        );

        return app(ExportService::class)->csv($rows, $this->reports->csvHeaders(), 'stitching-orders');
    }

    /** @return array<string, mixed> */
    private function filters(Request $request): array
    {
        $data = $request->validate([
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
            'tailor_id' => ['nullable', 'integer'],
            'status' => ['nullable', 'string', Rule::in(ProductionStatus::values())],
            'payment_status' => ['nullable', 'string', Rule::in(array_column(PaymentStatus::cases(), 'value'))],
            'garment_type_id' => ['nullable', 'integer'],
        ]);

        return [
            'date_from' => $data['date_from'] ?? null,
            'date_to' => $data['date_to'] ?? null,
            'tailor_id' => isset($data['tailor_id']) ? (int) $data['tailor_id'] : null,
            'status' => $data['status'] ?? null,
            'payment_status' => $data['payment_status'] ?? null,
            'garment_type_id' => isset($data['garment_type_id']) ? (int) $data['garment_type_id'] : null,
        ];
    }
}
