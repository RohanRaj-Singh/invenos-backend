<?php

namespace App\Http\Controllers;

use App\Domains\Organization\Enums\OrganizationRole;
use App\Domains\Organization\Services\OrganizationAuditService;
use App\Models\Organization;
use App\Models\PlatformAdmin;
use App\Models\User;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class SetupController extends Controller
{
    public function show(): Response|RedirectResponse
    {
        if (User::withTrashed()->exists()) {
            return redirect()->route('login');
        }

        return Inertia::render('Auth/Setup');
    }

    public function store(Request $request, OrganizationAuditService $audit): RedirectResponse
    {
        if (User::withTrashed()->exists()) {
            abort(404);
        }

        $data = $request->validate([
            'business_name' => ['required', 'string', 'max:255'],
            'business_code' => ['required', 'string', 'max:50', 'unique:organizations,code'],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'username' => [
                'required',
                'string',
                'max:100',
                'regex:/^[A-Za-z0-9._-]+$/',
                'unique:users,username',
            ],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        // Two simultaneous first-run requests must not create two owners.
        // The lock is best-effort: a cache failure must not block setup.
        $lock = null;
        try {
            $lock = Cache::lock('invenos:first-run-setup', 30);
            $lock->block(5);
        } catch (LockTimeoutException) {
            abort(409, 'Setup is already in progress.');
        } catch (Throwable $exception) {
            report($exception);
            $lock = null;
        }

        try {
            // Re-check under the lock: another request may have completed.
            if (User::withTrashed()->exists()) {
                abort(404);
            }

            [$user, $organization] = DB::transaction(function () use ($data, $audit) {
                $user = User::create([
                    'name' => $data['name'],
                    'email' => strtolower(trim($data['email'])),
                    'username' => $data['username'],
                    'password' => Hash::make($data['password']),
                    'role' => 'salesman',
                    'active' => true,
                ]);

                PlatformAdmin::create([
                    'user_id' => $user->id,
                    'is_primary' => true,
                    'created_by' => $user->id,
                ]);

                $organization = Organization::create([
                    'name' => $data['business_name'],
                    'code' => strtoupper(trim($data['business_code'])),
                    'status' => 'active',
                ]);

                $organization->users()->attach($user->id, [
                    'role' => OrganizationRole::Owner->value,
                    'status' => 'active',
                    'joined_at' => now(),
                ]);

                $audit->log(
                    $user,
                    $organization,
                    'organization.created',
                    "Business '{$organization->name}' created during first-run setup.",
                );

                return [$user, $organization];
            });
        } finally {
            $lock?->release();
        }

        Auth::login($user);
        $request->session()->put('active_organization_id', $organization->id);
        $request->session()->forget('active_company_id');
        $request->session()->regenerate();

        return redirect()->route('workspace.index')
            ->with('success', 'Business created. Add your first company to continue.');
    }
}
