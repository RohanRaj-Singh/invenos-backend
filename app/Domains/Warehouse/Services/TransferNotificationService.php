<?php

namespace App\Domains\Warehouse\Services;

use App\Domains\Authorization\AuthorizationService;
use App\Models\Company;
use App\Models\CompanyNotification;
use App\Models\WarehouseTransfer;
use Illuminate\Support\Facades\Log;

class TransferNotificationService
{
    public function __construct(
        private readonly AuthorizationService $authorization,
    ) {}

    public function transferEvent(
        WarehouseTransfer $transfer,
        string $event,
        string $title,
        string $body,
        string $permission,
        int $companyId,
    ): void {
        try {
            $company = Company::query()->whereKey($companyId)->where('status', 'active')->first();

            if ($company === null) {
                return;
            }

            $transfer->loadMissing('sourceCompany', 'destinationCompany');

            foreach ($company->users()->wherePivot('status', 'active')->get() as $user) {
                if (! $this->authorization->companyAllows($user, $company, $permission)) {
                    continue;
                }

                $notification = CompanyNotification::firstOrCreate(
                    [
                        'company_id' => $company->id,
                        'user_id' => $user->id,
                        'event_key' => "transfer:{$transfer->id}:{$event}:{$company->id}",
                    ],
                    [
                        'transfer_id' => $transfer->id,
                        'type' => 'warehouse_transfer',
                        'title' => $title,
                        'body' => $body,
                        'url' => "/transfers/{$transfer->id}",
                    ],
                );

                if ($notification->wasRecentlyCreated) {
                    NotificationInboxService::forget($user, $company);
                }
            }
        } catch (\Throwable $exception) {
            Log::warning('Transfer notification failed.', [
                'transfer_id' => $transfer->id,
                'event' => $event,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}
