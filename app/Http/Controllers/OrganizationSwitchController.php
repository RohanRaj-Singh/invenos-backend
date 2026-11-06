<?php

namespace App\Http\Controllers;

use App\Domains\Organization\OrganizationContext;
use App\Domains\Organization\Services\OrganizationResolver;
use App\Models\Company;
use App\Models\Organization;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationSwitchController extends Controller
{
    public function select(Request $request, OrganizationResolver $resolver): Response|RedirectResponse
    {
        $organizations = $resolver->adminOrganizations($request->user());

        if ($organizations->isEmpty()) {
            abort(403, 'You do not have organization administration access.');
        }

        if ($organizations->count() === 1) {
            $request->session()->put('active_organization_id', $organizations->first()->id);

            return redirect()->route('workspace.index');
        }

        return Inertia::render('Organization/SelectOrganization', [
            'organizations' => $organizations->map(fn (Organization $organization) => [
                'id' => $organization->id,
                'name' => $organization->name,
                'code' => $organization->code,
            ])->values(),
            'currentOrganizationId' => app(OrganizationContext::class)->organizationId(),
        ]);
    }

    public function store(Request $request, OrganizationResolver $resolver): RedirectResponse
    {
        $data = $request->validate([
            'organization_id' => ['required', 'integer'],
        ]);

        $organization = $resolver->adminOrganizations($request->user())
            ->firstWhere('id', (int) $data['organization_id']);

        if ($organization === null) {
            throw ValidationException::withMessages([
                'organization_id' => 'You do not have organization administration access.',
            ]);
        }

        $request->session()->put('active_organization_id', $organization->id);

        $activeCompany = $request->session()->get('active_company_id');
        if ($activeCompany !== null) {
            $company = Company::query()->find($activeCompany);

            if ($company === null || $company->organization_id !== $organization->id) {
                $request->session()->forget('active_company_id');
            }
        }

        $request->session()->regenerate();

        return redirect()
            ->route('workspace.index')
            ->with('success', "Switched to {$organization->name}.");
    }
}
