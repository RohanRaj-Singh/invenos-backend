<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Warehouse\Services\NotificationInboxService;
use App\Models\CompanyNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function read(Request $request, CompanyNotification $notification): RedirectResponse
    {
        $company = app(CompanyContext::class)->requireCompany();

        abort_unless(
            (int) $notification->company_id === (int) $company->id
            && (int) $notification->user_id === (int) $request->user()->id,
            404,
        );

        $notification->update(['read_at' => $notification->read_at ?? now()]);
        NotificationInboxService::forget($request->user(), $company);

        return back();
    }

    public function readAll(Request $request): RedirectResponse
    {
        $company = app(CompanyContext::class)->requireCompany();

        CompanyNotification::query()
            ->where('company_id', $company->id)
            ->where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        NotificationInboxService::forget($request->user(), $company);

        return back();
    }
}
