<?php

namespace App\Http\Controllers;

use App\Domains\Organization\Enums\OrganizationRole;
use App\Domains\Organization\Services\OrganizationAuditService;
use App\Models\Organization;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PlatformOrganizationController extends Controller
{
    public function index(): Response
    {
        $organizations = Organization::query()
            ->withCount(['companies', 'users'])
            ->orderBy('name')
            ->get()
            ->map(fn (Organization $organization) => [
                'id' => $organization->id,
                'name' => $organization->name,
                'code' => $organization->code,
                'legal_name' => $organization->legal_name,
                'status' => $organization->status,
                'companies_count' => $organization->companies_count,
                'members_count' => $organization->users_count,
                'created_at' => $organization->created_at,
            ])
            ->values();

        return Inertia::render('Platform/Organizations', [
            'organizations' => $organizations,
        ]);
    }

    public function store(Request $request, OrganizationAuditService $audit): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => ['required', 'string', 'max:50', Rule::unique('organizations', 'code')],
            'legal_name' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'address' => ['nullable', 'string', 'max:2000'],
            'website' => ['nullable', 'url', 'max:255'],
        ]);

        $organization = DB::transaction(function () use ($data, $request, $audit) {
            $organization = Organization::create([
                'name' => $data['name'],
                'code' => $data['code'],
                'legal_name' => $data['legal_name'] ?? null,
                'email' => $data['email'] ?? null,
                'phone' => $data['phone'] ?? null,
                'address' => $data['address'] ?? null,
                'website' => $data['website'] ?? null,
                'status' => 'active',
            ]);

            $user = $request->user();

            if ($user->organizations()->whereKey($organization->id)->exists()) {
                $user->organizations()->updateExistingPivot($organization->id, [
                    'role' => OrganizationRole::Owner->value,
                    'status' => 'active',
                    'joined_at' => now(),
                ]);
            } else {
                $user->organizations()->attach($organization->id, [
                    'role' => OrganizationRole::Owner->value,
                    'status' => 'active',
                    'joined_at' => now(),
                ]);
            }

            $audit->log(
                $user,
                $organization,
                'organization.created',
                "Organization '{$organization->name}' created.",
            );

            return $organization;
        });

        $request->session()->put('active_organization_id', $organization->id);

        return redirect()
            ->route('organization.index')
            ->with('success', "Organization '{$organization->name}' created.");
    }
}
