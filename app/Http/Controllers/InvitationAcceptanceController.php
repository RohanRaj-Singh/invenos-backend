<?php

namespace App\Http\Controllers;

use App\Domains\Organization\Services\OrganizationInvitationService;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class InvitationAcceptanceController extends Controller
{
    public function show(string $token, OrganizationInvitationService $invitations): Response
    {
        $invitation = $invitations->findPendingByToken($token);
        $existingUser = User::query()->where('email', $invitation->email)->first();
        $authenticated = Auth::user();

        return Inertia::render('Invitations/Accept', [
            'token' => $token,
            'invitation' => [
                'email' => $invitation->email,
                'role' => $invitation->role,
                'company_role' => $invitation->company_role,
                'organization' => [
                    'name' => $invitation->organization->name,
                    'code' => $invitation->organization->code,
                ],
                'company' => $invitation->company ? [
                    'name' => $invitation->company->name,
                    'code' => $invitation->company->code,
                ] : null,
                'expires_at' => $invitation->expires_at,
            ],
            'existingUser' => $existingUser !== null,
            'authenticatedEmail' => $authenticated?->email,
            'matchesAuthenticatedUser' => $authenticated !== null
                && strtolower($authenticated->email) === strtolower($invitation->email),
        ]);
    }

    public function store(string $token, Request $request, OrganizationInvitationService $invitations): RedirectResponse
    {
        $invitation = $invitations->findPendingByToken($token);
        $existingUser = User::query()->where('email', $invitation->email)->first();

        if ($existingUser !== null) {
            $user = $this->authenticateExistingUser($request, $invitation);
            $invitations->accept($invitation, $user);
            Auth::login($user);

            return redirect()->route('dashboard')->with('success', 'Invitation accepted.');
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:100', 'unique:users,username'],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        $user = DB::transaction(function () use ($data, $invitation, $invitations) {
            $user = User::create([
                'name' => $data['name'],
                'username' => $data['username'],
                'email' => $invitation->email,
                'password' => Hash::make($data['password']),
                'role' => 'salesman',
                'active' => true,
            ]);

            $invitations->accept($invitation, $user);

            return $user;
        });

        Auth::login($user);

        return redirect()->route('dashboard')->with('success', 'Invitation accepted.');
    }

    private function authenticateExistingUser(Request $request, Invitation $invitation): User
    {
        $authenticated = Auth::user();

        if ($authenticated !== null) {
            if (strtolower($authenticated->email) !== strtolower($invitation->email)) {
                throw ValidationException::withMessages([
                    'email' => 'Sign out and sign in with the invited email address.',
                ]);
            }

            return $authenticated;
        }

        $request->validate([
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt([
            'email' => $invitation->email,
            'password' => $request->input('password'),
            'active' => 1,
        ])) {
            throw ValidationException::withMessages([
                'password' => 'The password is incorrect.',
            ]);
        }

        return Auth::user();
    }
}
