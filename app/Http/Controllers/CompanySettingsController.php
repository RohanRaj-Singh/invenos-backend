<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Settings\DTOs\UpdateSettingsData;
use App\Domains\Settings\Services\CompanySettingService;
use App\Http\Requests\Settings\UpdateSettingsRequest;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class CompanySettingsController extends Controller
{
    public function edit(
        CompanyContext $context,
        CompanySettingService $settings,
    ): Response {
        $company = $context->requireCompany();

        return Inertia::render('Company/Settings', [
            'company' => [
                'id' => $company->id,
                'name' => $company->name,
                'code' => $company->code,
            ],
            'companySettings' => $settings->get($company),
        ]);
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
