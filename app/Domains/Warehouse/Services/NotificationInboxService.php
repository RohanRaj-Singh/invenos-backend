<?php

namespace App\Domains\Warehouse\Services;

use App\Models\Company;
use App\Models\CompanyNotification;
use App\Models\User;

class NotificationInboxService
{
    public function forUser(?User $user, ?Company $company): array
    {
        if ($user === null || $company === null) {
            return ['unread_count' => 0, 'items' => []];
        }

        $query = CompanyNotification::query()
            ->where('company_id', $company->id)
            ->where('user_id', $user->id);

        return [
            'unread_count' => (clone $query)->whereNull('read_at')->count(),
            'items' => $query
                ->orderByRaw('CASE WHEN read_at IS NULL THEN 0 ELSE 1 END')
                ->orderByDesc('created_at')
                ->limit(8)
                ->get(['id', 'title', 'body', 'url', 'read_at', 'created_at'])
                ->map(fn (CompanyNotification $notification) => [
                    'id' => $notification->id,
                    'title' => $notification->title,
                    'body' => $notification->body,
                    'url' => $notification->url,
                    'read' => $notification->read_at !== null,
                    'created_at' => $notification->created_at,
                ])
                ->values()
                ->all(),
        ];
    }
}
