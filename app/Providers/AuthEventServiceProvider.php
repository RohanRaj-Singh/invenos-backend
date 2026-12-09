<?php

namespace App\Providers;

use App\Domains\Authorization\Services\SecurityEventLogger;
use App\Models\User;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Lockout;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;

class AuthEventServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Event::listen(Login::class, function (Login $event) {
            if ($event->user instanceof User) {
                app(SecurityEventLogger::class)->record('auth.login', $event->user, 'User signed in.');
            }
        });

        Event::listen(Logout::class, function (Logout $event) {
            if ($event->user instanceof User) {
                app(SecurityEventLogger::class)->record('auth.logout', $event->user, 'User signed out.');
            }
        });

        Event::listen(PasswordReset::class, function (PasswordReset $event) {
            if ($event->user instanceof User) {
                app(SecurityEventLogger::class)->record('auth.password_reset', $event->user, 'Password reset completed.');
            }
        });

        Event::listen(Failed::class, function () {
            app(SecurityEventLogger::class)->failedLogin((string) request()->input('login', ''));
        });

        Event::listen(Lockout::class, function () {
            app(SecurityEventLogger::class)->failedLogin((string) request()->input('login', ''), true);
        });
    }
}
