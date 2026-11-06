<?php

namespace App\Http\Controllers;

use App\Domains\Organization\OrganizationContext;
use App\Models\AuditLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationAuditController extends Controller
{
    public function index(Request $request, OrganizationContext $context): Response
    {
        $organization = $context->requireOrganization();
        $perPage = min((int) $request->get('per_page', 50), 100);

        $logs = AuditLog::with('user')
            ->where('organization_id', $organization->id)
            ->orderByDesc('created_at')
            ->paginate($perPage)
            ->through(fn (AuditLog $log) => [
                'id' => $log->id,
                'user' => $log->user?->name ?? 'System',
                'event' => $log->event,
                'auditable_type' => class_basename($log->auditable_type),
                'auditable_id' => $log->auditable_id,
                'description' => $log->description,
                'reason' => $log->reason,
                'ip_address' => $log->ip_address,
                'created_at' => $log->created_at,
            ]);

        return Inertia::render('Organization/AuditLog', [
            'organization' => [
                'id' => $organization->id,
                'name' => $organization->name,
                'code' => $organization->code,
            ],
            'logs' => $logs->items(),
            'meta' => [
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
                'per_page' => $logs->perPage(),
                'total' => $logs->total(),
            ],
        ]);
    }
}
