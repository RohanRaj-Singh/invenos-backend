<?php

namespace App\Http\Controllers\Auth;

use App\Domains\Authorization\Services\SecurityEventLogger;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class PasswordController extends Controller
{
    /**
     * Update the user's password.
     */
    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', Password::defaults(), 'confirmed'],
        ]);

        $request->user()->update([
            'password' => Hash::make($validated['password']),
        ]);

        app(SecurityEventLogger::class)->record(
            'auth.password_changed',
            $request->user(),
            'Password changed from the account profile.',
        );

        // AuthenticateSession stores the password hash in each session and
        // checks it on every request. Changing the hash here invalidates the
        // other devices on their next request while this request stores the
        // new hash for the current session.
        return back();
    }
}
