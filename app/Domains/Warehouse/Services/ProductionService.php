<?php

namespace App\Domains\Warehouse\Services;

use App\Domains\Company\CompanyContext;
use App\Domains\Contracts\InventoryOperations;
use App\Domains\Products\Services\ProductQuantityService;
use App\Domains\Settings\Services\CompanySettingService;
use App\Models\AuditLog;
use App\Models\Product;
use App\Models\User;
use App\Models\WarehouseProductionEntry;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ProductionService
{
    public function __construct(
        private readonly InventoryOperations $inventory,
        private readonly ProductQuantityService $quantities,
        private readonly CompanySettingService $settings,
    ) {}

    public function create(
        int $productId,
        float $quantity,
        float $baseCost,
        float $packagingCost,
        float $labourCost,
        float $otherCost,
        ?string $productionDate = null,
        ?string $notes = null,
        ?User $actor = null,
        ?string $idempotencyKey = null,
        ?string $unitKey = null,
    ): WarehouseProductionEntry {
        $company = app(CompanyContext::class)->requireCompany();

        if ($idempotencyKey !== null) {
            $existing = WarehouseProductionEntry::forCompany($company->id)
                ->where('idempotency_key', $idempotencyKey)
                ->first();

            if ($existing !== null) {
                return $existing->load('product', 'createdBy');
            }
        }

        $product = Product::withoutGlobalScope('company')->withArchived()->findOrFail($productId);

        if ((int) $product->company_id !== (int) $company->id) {
            throw ValidationException::withMessages(['product_id' => 'The product does not belong to this company.']);
        }

        if ($product->isArchived()) {
            throw ValidationException::withMessages(['product_id' => 'Archived products cannot be produced.']);
        }

        if (! $product->track_inventory) {
            throw ValidationException::withMessages(['product_id' => 'This product does not track inventory.']);
        }

        if ($quantity <= 0) {
            throw ValidationException::withMessages(['quantity' => 'Quantity must be greater than zero.']);
        }

        foreach (['base_cost' => $baseCost, 'packaging_cost' => $packagingCost, 'labour_cost' => $labourCost, 'other_cost' => $otherCost] as $field => $value) {
            if (! is_finite($value) || $value < 0) {
                throw ValidationException::withMessages([$field => 'Production costs cannot be negative.']);
            }
        }

        $normalized = $this->quantities->normalize($product, $quantity, $unitKey);
        $stockQuantity = $normalized['stock_quantity'];
        $totalCost = round($baseCost + $packagingCost + $labourCost + $otherCost, 2);

        if ($totalCost <= 0) {
            throw ValidationException::withMessages([
                'base_cost' => 'Production cost must be greater than zero.',
            ]);
        }

        $unitCost = round($totalCost / $stockQuantity, 6);

        return DB::transaction(function () use (
            $company, $product, $stockQuantity, $normalized, $baseCost, $packagingCost,
            $labourCost, $otherCost, $totalCost, $unitCost, $productionDate, $notes, $actor,
            $idempotencyKey,
        ) {
            $entry = WarehouseProductionEntry::create([
                'company_id' => $company->id,
                'entry_number' => $this->nextEntryNumber($company->id),
                'product_id' => $product->id,
                'production_date' => $productionDate ?: now()->format('Y-m-d'),
                'quantity' => $stockQuantity,
                'entered_quantity' => $normalized['entered_quantity'],
                'entered_unit_key' => $normalized['entered_unit_key'],
                'entered_unit_id' => $normalized['entered_unit_id'],
                'entered_unit_name' => $normalized['entered_unit_name'],
                'conversion_factor' => $normalized['conversion_factor'],
                'stock_unit_id' => $normalized['stock_unit_id'],
                'base_cost' => $baseCost,
                'packaging_cost' => $packagingCost,
                'labour_cost' => $labourCost,
                'other_cost' => $otherCost,
                'total_cost' => $totalCost,
                'unit_cost' => $unitCost,
                'status' => WarehouseProductionEntry::STATUS_POSTED,
                'idempotency_key' => $idempotencyKey,
                'created_by' => $actor?->id,
                'posted_at' => now(),
                'notes' => $notes,
            ]);

            try {
                $receipt = $this->inventory->receiveProduction(
                    productId: $product->id,
                    quantity: $stockQuantity,
                    unitCost: $unitCost,
                    reference: $entry->entry_number,
                    user: $actor?->username,
                    documentDate: $entry->production_date?->format('Y-m-d'),
                    idempotencyKey: $idempotencyKey !== null
                        ? 'production:' . $company->id . ':' . $idempotencyKey
                        : null,
                );
            } catch (\InvalidArgumentException $exception) {
                throw ValidationException::withMessages(['production' => $exception->getMessage()]);
            }

            $entry->update([
                'inventory_transaction_id' => $receipt['transaction']->id,
                'previous_stock_quantity' => $receipt['previous_stock_quantity'],
                'previous_average_cost' => $receipt['previous_average_cost'],
                'previous_uncosted_qty' => $receipt['previous_uncosted_qty'],
            ]);

            $this->applyProductionPurchasePrice($company, $product, $unitCost, $entry, $actor);

            DB::afterCommit(fn () => event(new \App\Events\ProductionPosted(
                (int) $entry->id,
                (int) $company->id,
            )));

            return $entry->fresh()->load('product', 'createdBy', 'inventoryTransaction');
        });
    }

    public function reverse(int $id, ?string $reason = null, ?User $actor = null): WarehouseProductionEntry
    {
        $company = app(CompanyContext::class)->requireCompany();

        return DB::transaction(function () use ($id, $company, $reason, $actor) {
            $entry = WarehouseProductionEntry::forCompany($company->id)
                ->with('product')
                ->lockForUpdate()
                ->findOrFail($id);

            if ($entry->status !== WarehouseProductionEntry::STATUS_POSTED || $entry->reversed_at !== null) {
                throw ValidationException::withMessages([
                    'production' => 'Only an active posted production entry can be reversed.',
                ]);
            }

            if ($entry->inventory_transaction_id === null) {
                throw ValidationException::withMessages([
                    'production' => 'This production entry has no inventory receipt to reverse.',
                ]);
            }

            try {
                $this->inventory->reverseProduction(
                    productId: (int) $entry->product_id,
                    quantity: (float) $entry->quantity,
                    productionInventoryTransactionId: (int) $entry->inventory_transaction_id,
                    restoreAverageCost: $entry->previous_average_cost === null ? null : (float) $entry->previous_average_cost,
                    restoreUncostedQty: (float) ($entry->previous_uncosted_qty ?? 0),
                    reference: 'REV-' . $entry->entry_number,
                    notes: $reason ?: 'Production entry reversed',
                    user: $actor?->username,
                    idempotencyKey: 'production-reversal:' . $company->id . ':' . $entry->id,
                );
            } catch (\InvalidArgumentException $exception) {
                throw ValidationException::withMessages(['production' => $exception->getMessage()]);
            }

            $entry->update([
                'status' => WarehouseProductionEntry::STATUS_REVERSED,
                'reversed_at' => now(),
                'reversed_by' => $actor?->id,
                'reverse_reason' => $reason,
            ]);

            return $entry->fresh()->load('product', 'createdBy', 'reversedBy', 'inventoryTransaction');
        });
    }

    private function applyProductionPurchasePrice(
        $company,
        Product $product,
        float $unitCost,
        WarehouseProductionEntry $entry,
        ?User $actor,
    ): void {
        if (($this->settings->get($company)['production']['update_purchase_price_from_cost'] ?? false) !== true) {
            return;
        }

        if ($unitCost <= 0) {
            return;
        }

        $locked = Product::withArchived()->lockForUpdate()->findOrFail($product->id);
        $previous = $locked->default_purchase_cost;
        if ($previous !== null && abs((float) $previous - $unitCost) < 0.0000001) {
            return;
        }

        $locked->default_purchase_cost = $unitCost;
        $locked->save();

        AuditLog::create([
            'user_id' => $actor?->id,
            'organization_id' => $company->organization_id,
            'event' => 'production.purchase_price_updated',
            'auditable_type' => Product::class,
            'auditable_id' => $locked->id,
            'description' => "Purchase price updated from "
                . ($previous === null ? 'unset' : number_format((float) $previous, 2, '.', ''))
                . " to " . number_format($unitCost, 6, '.', '')
                . " per {$locked->base_unit_id} by production {$entry->entry_number}",
            'reason' => 'Automatic production price policy',
            'ip_address' => request()->ip(),
        ]);
    }

    private function nextEntryNumber(int $companyId): string
    {
        $prefix = 'PROD-' . now()->format('Ymd') . '-';
        $count = WarehouseProductionEntry::forCompany($companyId)
            ->where('entry_number', 'like', $prefix . '%')
            ->count() + 1;

        do {
            $number = $prefix . str_pad((string) $count, 4, '0', STR_PAD_LEFT);
            $exists = WarehouseProductionEntry::forCompany($companyId)->where('entry_number', $number)->exists();
            $count++;
        } while ($exists);

        return $number;
    }
}
