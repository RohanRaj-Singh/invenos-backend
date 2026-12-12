<?php

namespace App\Http\Controllers\Stitching;

use App\Domains\Company\CompanyContext;
use App\Domains\Stitching\Services\StitchingReportService;
use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private readonly CompanyContext $context,
        private readonly StitchingReportService $reports,
    ) {}

    public function index(): Response
    {
        $company = $this->context->requireCompany();

        return Inertia::render('stitching/Dashboard', [
            'stats' => $this->reports->dashboard($company),
            'recentOrders' => $this->reports->recentOrders($company),
            'overdueOrders' => $this->reports->overdueOrders($company),
        ]);
    }
}
