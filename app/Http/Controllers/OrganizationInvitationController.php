<?php

namespace App\Http\Controllers;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Domains\Organization\OrganizationContext;
use App\Domains\Organization\Services\OrganizationInvitationService;
use App\Models\Invitation;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationInvitationController extends Controller
{
    public function index(OrganizationContext $context): Response
    {
        $organization = $context->requireOrganization();

        $invitations = Invitation::query()
            ->with(['company', 'invitedBy', 'acceptedBy'])
            ->where('organization_id', $organization->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Invitation $invitation) => [
                'id' => $invitation->id,
                'email' => $invitation->email,
                'role' => $invitation->role,
                'company' => $invitation->company ? [
                    'id' => $invitation->company->id,
                    'name' => $invitation->company->name,
                    'code' => $invitation->company->code,
                ] : null,
                'company_role' => $invitation->company_role,
                'status' => $invitation->status(),
                'expires_at' => $invitation->expires_at,
                'sent_at' => $invitation->sent_at,
                'accepted_at' => $invitation->accepted_at,
                'revoked_at' => $invitation->revoked_at,
                'invited_by' => $invitation->invitedBy?->name,
                'accepted_by' => $invitation->acceptedBy?->name,
                'created_at' => $invitation->created_at,
            ])
            ->values();

        return Inertia::render('Organization/Invitations', [
            'organization' => [
                'id' => $organization->id,
                'name' => $organization->name,
                'code' => $organization->code,
            ],
            'invitations' => $invitations,
            'companies' => $organization->companies()
                ->where('status', 'active')
                ->orderBy('name')
                ->get(['id', 'name', 'code'])
                ->toArray(),
            'roles' => collect([OrganizationRole::Admin, OrganizationRole::Member])
                ->map(fn (OrganizationRole $role) => ['value' => $role->value, 'label' => $role->label()])
                ->values(),
            'companyRoles' => collect(CompanyRole::assignable())
                ->map(fn (CompanyRole $role) => ['value' => $role->value, 'label' => $role->label()])
                ->values(),
        ]);
    }

    public function store(Request $request, OrganizationContext $context, OrganizationInvitationService $invitations): RedirectResponse
    {
        $organization = $context->requireOrganization();

        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'role' => ['required', Rule::in([OrganizationRole::Admin->value, OrganizationRole::Member->value])],
            'company_id' => [
                'nullable',
                'integer',
                Rule::exists('companies', 'id')->where('organization_id', $organization->id),
            ],
            'company_role' => ['nullable', Rule::in(array_map(fn (CompanyRole $role) => $role->value, CompanyRole::cases()))],
        ]);

        if (! empty($data['company_id']) && empty($data['company_role'])) {
            return back()->withErrors(['company_role' => 'Select a company role when granting company access.']);
        }

        [$invitation, $token] = $invitations->create($request->user(), $organization, $data);

        return back()
            ->with('success', "Invitation created for {$invitation->email}.")
            ->with('invitation_url', route('invitations.accept', ['token' => $token]));
    }

    public function revoke(Request $request, Invitation $invitation, OrganizationContext $context, OrganizationInvitationService $invitations): RedirectResponse
    {
        $organization = $context->requireOrganization();
        $invitations->revoke($request->user(), $organization, $invitation);

        return back()->with('success', "Invitation for {$invitation->email} revoked.");
    }
}
