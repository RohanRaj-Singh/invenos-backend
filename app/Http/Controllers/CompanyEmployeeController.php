<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Services\UserProvisioningService;
use App\Models\CommissionRule;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CompanyEmployeeController extends Controller
{
    public function index(CompanyContext $context): Response
    {
        $company = $context->requireCompany();

        $members = $company->users()
            ->orderBy('name')
            ->get()
            ->map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
                'role' => $user->pivot->role,
                'status' => $user->pivot->status ?? 'active',
                'max_discount_pct' => $user->pivot->max_discount_pct === null ? null : (float) $user->pivot->max_discount_pct,
                'joined_at' => $user->pivot->joined_at,
                'commission_rules' => CommissionRule::forCompany($company->id)->where('user_id', $user->id)->count(),
                'is_self' => $user->id === request()->user()?->id,
            ])
            ->values();

        return Inertia::render('Company/Employees', [
            'company' => $company->only(['id', 'name', 'code']),
            'employees' => $members,
            'roles' => collect(CompanyRole::assignable())
                ->map(fn (CompanyRole $role) => ['value' => $role->value, 'label' => $role->label()])
                ->values(),
            'statuses' => ['active', 'suspended', 'revoked'],
        ]);
    }

    public function store(Request $request, CompanyContext $context, UserProvisioningService $provisioning): RedirectResponse
    {
        $company = $context->requireCompany();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'username' => [
                'nullable',
                'string',
                'max:100',
                'regex:/^[A-Za-z0-9._-]+$/',
                'unique:users,username',
            ],
            'role' => ['required', Rule::in(array_map(fn (CompanyRole $r) => $r->value, CompanyRole::assignable()))],
        ]);

        $result = $provisioning->provisionCompanyEmployee($request->user(), $company, $data);

        return back()
            ->with('success', "Account created for {$result['user']->name}.")
            ->with('initial_credentials', [
                'name' => $result['user']->name,
                'email' => $result['user']->email,
                'username' => $result['user']->username,
                'password' => $result['password'],
            ]);
    }

    public function update(Request $request, User $user, CompanyContext $context): RedirectResponse
    {
        $company = $context->requireCompany();
        $membership = DB::table('company_user')->where('company_id', $company->id)->where('user_id', $user->id)->first();

        abort_if($membership === null, 404);

        if ($user->id === $request->user()->id) {
            throw ValidationException::withMessages([
                'role' => 'You cannot change your own role or status.',
            ]);
        }

        $data = $request->validate([
            'role' => ['nullable', Rule::in(array_map(fn (CompanyRole $r) => $r->value, CompanyRole::assignable()))],
            'status' => ['nullable', Rule::in(['active', 'suspended', 'revoked'])],
        ]);

        $newRole = $data['role'] ?? $membership->role;
        $newStatus = $data['status'] ?? ($membership->status ?? 'active');

        $this->guardLastAdmin($company->id, $user->id, $membership->role, $membership->status ?? 'active', $newRole, $newStatus);

        $updates = [
            'role' => $newRole,
            'status' => $newStatus,
            'suspended_at' => $newStatus === 'suspended' ? now() : null,
            'revoked_at' => $newStatus === 'revoked' ? now() : null,
            'updated_at' => now(),
        ];

        // A role change starts from a clean capability profile. Otherwise an
        // explicit grant from a previous role would survive a demotion.
        if ($newRole !== $membership->role) {
            $updates['permission_overrides'] = null;
            $updates['max_discount_pct'] = null;
        }

        DB::table('company_user')->where('company_id', $company->id)->where('user_id', $user->id)->update($updates);

        return back()->with('success', "{$user->name}'s access updated.");
    }

    public function destroy(Request $request, User $user, CompanyContext $context): RedirectResponse
    {
        $company = $context->requireCompany();
        $membership = DB::table('company_user')->where('company_id', $company->id)->where('user_id', $user->id)->first();

        abort_if($membership === null, 404);

        if ($user->id === $request->user()->id) {
            throw ValidationException::withMessages([
                'member' => 'You cannot remove your own company access.',
            ]);
        }

        $this->guardLastAdmin($company->id, $user->id, $membership->role, $membership->status ?? 'active', null, 'removed');

        DB::table('company_user')->where('company_id', $company->id)->where('user_id', $user->id)->delete();

        return back()->with('success', "{$user->name} was removed from the company.");
    }

    public function resetPassword(Request $request, User $user, CompanyContext $context): RedirectResponse
    {
        $company = $context->requireCompany();

        $isMember = DB::table('company_user')
            ->where('company_id', $company->id)
            ->where('user_id', $user->id)
            ->exists();

        abort_unless($isMember, 404);

        $data = $request->validate([
            'password' => ['required', 'string', 'max:255', Rules\Password::defaults()],
        ]);

        $user->forceFill([
            'password' => Hash::make($data['password']),
            'remember_token' => Str::random(60),
        ])->save();

        return back()->with('success', "Password updated for {$user->name}.");
    }

    private function guardLastAdmin(int $companyId, int $targetId, string $currentRole, string $currentStatus, ?string $newRole, string $newStatus): void
    {
        $wasAdmin = in_array($currentRole, ['admin', 'manager'], true) && $currentStatus === 'active';
        $willBeAdmin = ($newRole === null ? false : in_array($newRole, ['admin', 'manager'], true)) && $newStatus === 'active';

        if (! $wasAdmin || $willBeAdmin) {
            return;
        }

        $activeAdmins = DB::table('company_user')
            ->where('company_id', $companyId)
            ->where('status', 'active')
            ->whereIn('role', ['admin', 'manager'])
            ->count();

        if ($activeAdmins <= 1) {
            throw ValidationException::withMessages([
                'role' => 'A company must keep at least one active administrator.',
            ]);
        }
    }
}
