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

        return redirect()->intended($this->defaultDestination($request->user()));
    }

    private function defaultDestination(\App\Models\User $user): string
    {
        // Platform administrators land in the global workspace, not a company.
        if ($user->isAdmin()) {
            return route('workspace.index', absolute: false);
        }

        $companies = app(CompanyResolver::class)->accessibleCompanies($user);

        if ($companies->count() > 1) {
            return route('workspace.index', absolute: false);
        }

        if ($companies->count() === 1) {
            return route('dashboard', absolute: false);
        }

        // No company access is an onboarding/selection state, not a dashboard
        // state. Workspace owns company creation and organization selection.
        return route('workspace.index', absolute: false);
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
