<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Mail\OrganizationInvitationMail;
use App\Models\CommissionRule;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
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

        $invitations = Invitation::query()
            ->where('organization_id', $company->organization_id)
            ->where('company_id', $company->id)
            ->whereNull('accepted_at')
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Invitation $invitation) => [
                'id' => $invitation->id,
                'email' => $invitation->email,
                'company_role' => $invitation->company_role,
                'expires_at' => $invitation->expires_at,
            ])
            ->values();

        return Inertia::render('Company/Employees', [
            'company' => $company->only(['id', 'name', 'code']),
            'employees' => $members,
            'invitations' => $invitations,
            'roles' => collect(CompanyRole::assignable())
                ->map(fn (CompanyRole $role) => ['value' => $role->value, 'label' => $role->label()])
                ->values(),
            'statuses' => ['active', 'suspended', 'revoked'],
        ]);
    }

    public function store(Request $request, CompanyContext $context): RedirectResponse
    {
        $company = $context->requireCompany();

        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'role' => ['required', Rule::in(array_map(fn (CompanyRole $r) => $r->value, CompanyRole::assignable()))],
        ]);

        $email = Str::lower(trim($data['email']));

        $existing = User::query()->where('email', $email)->first();

        if ($existing !== null && DB::table('company_user')
            ->where('company_id', $company->id)
            ->where('user_id', $existing->id)
            ->exists()) {
            throw ValidationException::withMessages(['email' => 'This person already belongs to the company.']);
        }

        $pending = Invitation::query()->pending()
            ->where('organization_id', $company->organization_id)
            ->where('company_id', $company->id)
            ->where('email', $email)
            ->exists();

        if ($pending) {
            throw ValidationException::withMessages(['email' => 'A pending invitation already exists for this email.']);
        }

        $token = Str::random(60);

        $invitation = Invitation::create([
            'organization_id' => $company->organization_id,
            'company_id' => $company->id,
            'email' => $email,
            'role' => OrganizationRole::Member->value,
            'company_role' => $data['role'],
            'token_hash' => hash('sha256', $token),
            'invited_by_user_id' => $request->user()->id,
            'expires_at' => now()->addDays(7),
        ]);

        try {
            Mail::to($email)->send(new OrganizationInvitationMail($invitation->load('organization', 'company', 'invitedBy'), $token));
            $invitation->forceFill(['sent_at' => now()])->save();
        } catch (\Throwable $exception) {
            Log::warning('Company invitation email could not be sent.', ['invitation_id' => $invitation->id, 'error' => $exception->getMessage()]);
        }

        return back()
            ->with('success', "Invitation sent to {$email}.")
            ->with('invitation_url', route('invitations.accept', ['token' => $token]));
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

    public function resendInvitation(Request $request, int $invitation, CompanyContext $context): RedirectResponse
    {
        $company = $context->requireCompany();
        $model = Invitation::query()->where('company_id', $company->id)->findOrFail($invitation);

        if ($model->accepted_at !== null || $model->revoked_at !== null) {
            throw ValidationException::withMessages(['invitation' => 'This invitation is no longer pending.']);
        }

        $token = Str::random(60);

        $model->forceFill([
            'token_hash' => hash('sha256', $token),
            'expires_at' => now()->addDays(7),
            'sent_at' => null,
        ])->save();

        try {
            Mail::to($model->email)->send(new OrganizationInvitationMail($model->load('organization', 'company', 'invitedBy'), $token));
            $model->forceFill(['sent_at' => now()])->save();
        } catch (\Throwable $exception) {
            Log::warning('Company invitation resend failed.', ['invitation_id' => $model->id, 'error' => $exception->getMessage()]);
        }

        return back()
            ->with('success', "Invitation resent to {$model->email}.")
            ->with('invitation_url', route('invitations.accept', ['token' => $token]));
    }

    public function revokeInvitation(Request $request, int $invitation, CompanyContext $context): RedirectResponse
    {
        $company = $context->requireCompany();
        $model = Invitation::query()->where('company_id', $company->id)->findOrFail($invitation);

        if ($model->accepted_at !== null || $model->revoked_at !== null) {
            throw ValidationException::withMessages(['invitation' => 'This invitation is no longer revocable.']);
        }

        $model->forceFill(['revoked_at' => now()])->save();

        return back()->with('success', 'Invitation revoked.');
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
            'password' => ['required', 'string', 'min:4', 'max:255'],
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
