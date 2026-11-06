<?php

namespace App\Http\Controllers;

use App\Domains\Organization\OrganizationContext;
use App\Domains\Organization\Services\OrganizationAuditService;
use App\Domains\Organization\Services\OrganizationResolver;
use App\Domains\Organization\Services\OrganizationSettingService;
use App\Http\Requests\Organization\UpdateOrganizationRequest;
use App\Models\Organization;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationController extends Controller
{
    public function index(
        OrganizationContext $context,
        OrganizationSettingService $settings,
    ): Response {
        $organization = $context->requireOrganization();

        return Inertia::render('Organization/Overview', [
            'organization' => $this->payload($organization),
            'settings' => $settings->get($organization),
            'statuses' => ['active', 'inactive', 'suspended'],
            'companies_count' => $organization->companies()->count(),
            'members_count' => $organization->users()->count(),
        ]);
    }

    public function update(
        UpdateOrganizationRequest $request,
        OrganizationContext $context,
        OrganizationSettingService $settings,
        OrganizationResolver $resolver,
        OrganizationAuditService $audit,
    ): RedirectResponse {
        $organization = $context->requireOrganization();
        $data = $request->validated();

        if ($data['status'] !== 'active' && $organization->status === 'active') {
            $otherAdminOrganizations = $resolver->adminOrganizations($request->user())
                ->where('id', '!=', $organization->id);

            if ($otherAdminOrganizations->isEmpty()) {
                throw ValidationException::withMessages([
                    'status' => 'You cannot suspend or deactivate your only administrable organization.',
                ]);
            }
        }

        DB::transaction(function () use ($organization, $data, $settings, $request, $audit) {
            $organization->update([
                'name' => $data['name'],
                'legal_name' => $data['legal_name'] ?? null,
                'email' => $data['email'] ?? null,
                'phone' => $data['phone'] ?? null,
                'address' => $data['address'] ?? null,
                'website' => $data['website'] ?? null,
                'status' => $data['status'],
            ]);

            if (isset($data['settings'])) {
                $settings->update($organization, $data['settings']);
            }

            $audit->log(
                $request->user(),
                $organization,
                'organization.updated',
                "Organization '{$organization->name}' updated.",
            );
        });

        if ($data['status'] !== 'active') {
            $request->session()->forget('active_organization_id');

            return redirect()
                ->route('organization.select')
                ->with('success', 'Organization updated. Select an active organization to continue.');
        }

        return back()->with('success', 'Organization updated.');
    }

    private function payload(Organization $organization): array
    {
        return [
            'id' => $organization->id,
            'name' => $organization->name,
            'code' => $organization->code,
            'legal_name' => $organization->legal_name,
            'email' => $organization->email,
            'phone' => $organization->phone,
            'address' => $organization->address,
            'website' => $organization->website,
            'status' => $organization->status,
            'created_at' => $organization->created_at,
        ];
    }
}
