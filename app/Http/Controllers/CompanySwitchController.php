<?php

namespace App\Http\Controllers;

use App\Domains\Company\Services\CompanyResolver;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class CompanySwitchController extends Controller
{
    public function store(Request $request, CompanyResolver $resolver): RedirectResponse
    {
        $data = $request->validate([
            'company_id' => ['required', 'integer'],
        ]);

        $company = $resolver->accessibleCompanies($request->user())
            ->firstWhere('id', (int) $data['company_id']);

        if ($company === null) {
            throw ValidationException::withMessages([
                'company_id' => 'You do not have access to that company.',
            ]);
        }

        $request->session()->put('active_company_id', $company->id);
        $request->session()->put('active_organization_id', $company->organization_id);

        // The newest choice becomes the default for the next login.
        $request->user()->forceFill(['last_company_id' => $company->id])->save();

        $request->session()->regenerate();

        return redirect()->route('dashboard')
            ->with('success', "Switched to {$company->name}.");
    }
}
