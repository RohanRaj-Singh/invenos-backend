<?php

namespace App\Http\Controllers\Auth;

use App\Domains\Company\Services\CompanyResolver;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the login view.
     */
    public function create(): Response|RedirectResponse
    {
        if (User::withTrashed()->doesntExist()) {
            return redirect()->route('setup');
        }

        return Inertia::render('Auth/Login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => session('status'),
        ]);
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): RedirectResponse
    {
        if (User::withTrashed()->doesntExist()) {
            return redirect()->route('setup');
        }

        $request->authenticate();

        $request->session()->regenerate();

        return redirect()->intended($this->defaultDestination($request, $request->user()));
    }

    private function defaultDestination(Request $request, User $user): string
    {
        $companies = app(CompanyResolver::class)->accessibleCompanies($user);

        // Resume where the user last worked. The stored company is only used
        // when it is still accessible (active membership, organization and
        // company).
        $lastCompany = $user->last_company_id !== null
            ? $companies->firstWhere('id', (int) $user->last_company_id)
            : null;

        if ($lastCompany !== null) {
            $this->activateCompany($request, $lastCompany);

            return route('dashboard', absolute: false);
        }

        // Platform administrators without a remembered company land in the
        // global workspace.
        if ($user->isAdmin()) {
            return route('workspace.index', absolute: false);
        }

        if ($companies->count() > 1) {
            return route('workspace.index', absolute: false);
        }

        if ($companies->count() === 1) {
            $company = $companies->first();
            $this->activateCompany($request, $company);
            $user->forceFill(['last_company_id' => $company->id])->save();

            return route('dashboard', absolute: false);
        }

        // No company access is an onboarding/selection state, not a dashboard
        // state. Workspace owns company creation and organization selection.
        return route('workspace.index', absolute: false);
    }

    private function activateCompany(Request $request, \App\Models\Company $company): void
    {
        $request->session()->put('active_company_id', $company->id);
        $request->session()->put('active_organization_id', $company->organization_id);
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return redirect('/');
    }
}
