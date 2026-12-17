<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Company-scoped operational audit history.
 *
 * Platform audit lives under /utilities and stays platform-admin only; this
 * view is explicitly filtered to the active company.
 */
class CompanyAuditController extends Controller
{
    public function index(Request $request): Response
    {
        $company = app(CompanyContext::class)->requireCompany();

        $event = (string) $request->get('event', '');
        $userId = $request->get('user_id') ? (int) $request->get('user_id') : null;
        $dateFrom = (string) $request->get('date_from', '');
        $dateTo = (string) $request->get('date_to', '');
        $search = (string) $request->get('search', '');
        $perPage = min(max((int) $request->get('per_page', 50), 10), 100);

        $query = AuditLog::with('user:id,name')
            ->where('company_id', $company->id)
            ->when($event !== '', fn ($q) => $q->where('event', $event))
            ->when($userId, fn ($q) => $q->where('user_id', $userId))
            ->when($dateFrom !== '', fn ($q) => $q->whereDate('created_at', '>=', $dateFrom))
            ->when($dateTo !== '', fn ($q) => $q->whereDate('created_at', '<=', $dateTo))
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('description', 'like', "%{$search}%")
                        ->orWhere('event', 'like', "%{$search}%")
                        ->orWhere('reason', 'like', "%{$search}%")
                        ->orWhere('request_id', 'like', "%{$search}%")
                        ->orWhere('ip_address', 'like', "%{$search}%");
                });
            });

        $logs = $query->orderByDesc('created_at')->paginate($perPage)->withQueryString();

        return Inertia::render('Company/AuditLog', [
            'logs' => $logs->through(fn (AuditLog $log) => [
                'id' => $log->id,
                'user' => $log->user?->name ?? 'System',
                'event' => $log->event,
                'auditable_type' => class_basename((string) $log->auditable_type),
                'auditable_id' => $log->auditable_id,
                'description' => $log->description,
                'changes' => $log->changes,
                'reason' => $log->reason,
                'request_id' => $log->request_id,
                'ip_address' => $log->ip_address,
                'created_at' => $log->created_at,
            ])->items(),
            'meta' => [
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
                'per_page' => $logs->perPage(),
                'total' => $logs->total(),
            ],
            'filters' => [
                'event' => $event,
                'user_id' => $userId,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'search' => $search,
            ],
            'events' => AuditLog::where('company_id', $company->id)
                ->select('event')->distinct()->orderBy('event')->pluck('event'),
            'users' => User::whereHas('auditLogs', fn ($q) => $q->where('company_id', $company->id))
                ->orderBy('name')->get(['id', 'name']),
            'company' => $company->only(['id', 'name', 'code']),
        ]);
    }
}
