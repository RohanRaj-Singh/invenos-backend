<?php

namespace App\Http\Controllers;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Authorization\PermissionCatalog;
use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class EmployeeCapabilityController extends Controller
{
    public function show(User $user, CompanyContext $context): Response
    {
        $company = $context->requireCompany();
        $membership = DB::table('company_user')->where('company_id', $company->id)->where('user_id', $user->id)->first();
        abort_if($membership === null, 404);

        $role = CompanyRole::tryFrom((string) $membership->role) ?? CompanyRole::Salesman;

        $overrides = [];
        if (! empty($membership->permission_overrides)) {
            $decoded = is_string($membership->permission_overrides)
                ? json_decode($membership->permission_overrides, true)
                : $membership->permission_overrides;
            $overrides = is_array($decoded) ? $decoded : [];
        }

        $profile = app(\App\Domains\Authorization\CompanyRolePermissionMap::class)
            ->canonicalPermissions($role->profile());

        return Inertia::render('Company/EmployeeCapabilities', [
            'company' => $company->only(['id', 'name', 'code']),
            'employee' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'role' => $role->value,
                'role_label' => $role->label(),
            ],
            'catalog' => PermissionCatalog::companyPermissions(),
            'profile' => array_values($profile),
            'overrides' => $overrides,
            'maxDiscountPct' => $membership->max_discount_pct === null ? null : (float) $membership->max_discount_pct,
        ]);
    }

    public function update(Request $request, User $user, CompanyContext $context): RedirectResponse
    {
        $company = $context->requireCompany();
        $membership = DB::table('company_user')->where('company_id', $company->id)->where('user_id', $user->id)->first();
        abort_if($membership === null, 404);

        $actor = $request->user();

        if ((int) $actor->id === (int) $user->id) {
            abort(403, 'You cannot change your own capabilities.');
        }

        $data = $request->validate([
            'overrides' => ['nullable', 'array'],
            'overrides.*' => ['boolean'],
            'max_discount_pct' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ]);

        $overrides = $data['overrides'] ?? [];
        $allowed = PermissionCatalog::companyPermissions();
        $authorization = app(AuthorizationService::class);

        foreach ($overrides as $permission => $enabled) {
            if (! in_array($permission, $allowed, true)) {
                throw ValidationException::withMessages([
                    'overrides' => "Unknown capability: {$permission}.",
                ]);
            }

            // A capability manager cannot grant a capability they do not hold.
            if ($enabled && ! $authorization->companyAllows($actor, $company, $permission)) {
                throw ValidationException::withMessages([
                    'overrides' => "You cannot grant a capability you do not hold: {$permission}.",
                ]);
            }
        }

        DB::table('company_user')->where('company_id', $company->id)->where('user_id', $user->id)->update([
            'permission_overrides' => $overrides === [] ? null : json_encode($overrides),
            'max_discount_pct' => $data['max_discount_pct'] ?? null,
            'updated_at' => now(),
        ]);

        return back()->with('success', "Capabilities for {$user->name} saved.");
    }
}
