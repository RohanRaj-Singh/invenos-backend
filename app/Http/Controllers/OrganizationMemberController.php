<?php

namespace App\Http\Controllers;

use App\Domains\Organization\Enums\OrganizationMembershipStatus;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Domains\Organization\OrganizationContext;
use App\Domains\Organization\Services\OrganizationMembershipService;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationMemberController extends Controller
{
    public function index(OrganizationContext $context, OrganizationMembershipService $members): Response
    {
        $organization = $context->requireOrganization();

        return Inertia::render('Organization/Members', [
            'organization' => [
                'id' => $organization->id,
                'name' => $organization->name,
                'code' => $organization->code,
            ],
            'members' => $members->members($organization),
            'roles' => collect(OrganizationRole::cases())
                ->map(fn (OrganizationRole $role) => [
                    'value' => $role->value,
                    'label' => $role->label(),
                ])
                ->values(),
            'statuses' => collect(OrganizationMembershipStatus::cases())
                ->map(fn (OrganizationMembershipStatus $status) => [
                    'value' => $status->value,
                    'label' => $status->label(),
                ])
                ->values(),
            'currentUserId' => request()->user()?->id,
            'canTransferOwner' => $context->role() === OrganizationRole::Owner,
        ]);
    }

    public function update(
        Request $request,
        User $user,
        OrganizationContext $context,
        OrganizationMembershipService $members,
    ): RedirectResponse {
        $organization = $context->requireOrganization();

        $data = $request->validate([
            'role' => ['nullable', Rule::in(array_map(fn (OrganizationRole $role) => $role->value, OrganizationRole::cases()))],
            'status' => ['nullable', Rule::in(array_map(fn (OrganizationMembershipStatus $status) => $status->value, OrganizationMembershipStatus::cases()))],
        ]);

        $role = isset($data['role']) ? OrganizationRole::from($data['role']) : null;
        $status = isset($data['status']) ? OrganizationMembershipStatus::from($data['status']) : null;

        if ($role === null && $status === null) {
            throw ValidationException::withMessages([
                'member' => 'No membership change was provided.',
            ]);
        }

        $members->update($request->user(), $organization, $user, $role, $status);

        return back()->with('success', "Membership for '{$user->name}' updated.");
    }

    public function transferOwner(
        Request $request,
        OrganizationContext $context,
        OrganizationMembershipService $members,
    ): RedirectResponse {
        $organization = $context->requireOrganization();
        $data = $request->validate([
            'user_id' => ['required', 'integer', Rule::exists('users', 'id')->whereNull('deleted_at')],
        ]);

        $target = User::query()->findOrFail($data['user_id']);
        $members->transferOwnership($request->user(), $organization, $target);

        return back()->with('success', "Ownership transferred to '{$target->name}'.");
    }
}
