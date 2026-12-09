<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Inertia\Inertia;
use Inertia\Response;

class PasswordResetLinkController extends Controller
{
    /**
     * Display the password reset link request view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/ForgotPassword', [
            'status' => session('status'),
        ]);
    }

    /**
     * Handle an incoming password reset link request.
     *
     * @throws ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'email' => 'required|email',
        ]);

        $status = Password::sendResetLink(
            $request->only('email')
        );

        // Never say whether the address exists: the same response goes back
        // for an unknown account and a throttled one. The status stays in the
        // private log for support.
        if ($status !== Password::RESET_LINK_SENT) {
            Log::info('Password reset request did not send.', [
                'status' => $status,
                'ip' => $request->ip(),
            ]);
        }

        return back()->with('status', __('If an account exists for that email, a reset link has been sent.'));
    }
}
