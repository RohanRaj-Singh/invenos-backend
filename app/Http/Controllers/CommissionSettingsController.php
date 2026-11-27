<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Settings\Services\CompanySettingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class CommissionSettingsController extends Controller
{
    public function update(Request $request, CompanyContext $context, CompanySettingService $settings): RedirectResponse
    {
        $company = $context->requireCompany();

        $data = $request->validate([
            'enabled' => ['required', 'boolean'],
            'approval_required' => ['required', 'boolean'],
        ]);

        $settings->update($company, ['commission' => $data]);

        return back()->with('success', 'Commission settings saved.');
    }
}
