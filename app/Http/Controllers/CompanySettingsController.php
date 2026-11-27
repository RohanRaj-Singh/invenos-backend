<?php

namespace App\Http\Controllers;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\CompanyContext;
use App\Domains\Settings\DTOs\UpdateSettingsData;
use App\Domains\Settings\Services\CompanySettingService;
use App\Http\Requests\Settings\UpdateSettingsRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CompanySettingsController extends Controller
{
    public function index(Request $request, CompanyContext $context): Response
    {
        $company = $context->requireCompany();
        $auth = app(AuthorizationService::class);

        $allowed = $auth->companyAllows($request->user(), $company, 'settings.view')
            || $auth->companyAllows($request->user(), $company, 'employees.manage')
            || $auth->companyAllows($request->user(), $company, 'commissions.manage');

        abort_unless($allowed, 403);

        return Inertia::render('Company/Settings');
    }

    public function category(
        string $category,
        CompanyContext $context,
        CompanySettingService $settings,
    ): Response {
        $company = $context->requireCompany();

        return Inertia::render('Company/Settings/Category', [
            'category' => $category,
            'companySettings' => $settings->get($company),
        ]);
    }

    public function commissions(
        CompanyContext $context,
        CompanySettingService $settings,
    ): Response {
        $company = $context->requireCompany();

        return Inertia::render('Company/Settings/Commissions', [
            'commission' => $settings->get($company)['commission'] ?? [],
        ]);
    }

    public function employees(): RedirectResponse
    {
        return redirect()->route('company.employees.index');
    }

    public function update(
        UpdateSettingsRequest $request,
        CompanyContext $context,
        CompanySettingService $settings,
    ): RedirectResponse {
        $company = $context->requireCompany();

        $settings->update(
            $company,
            UpdateSettingsData::fromRequest($request->validated())->toArray(),
        );

        return back()->with('success', 'Settings saved.');
    }
}
