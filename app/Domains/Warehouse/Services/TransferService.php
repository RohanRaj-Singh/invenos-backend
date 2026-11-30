<?php

namespace App\Domains\Warehouse\Services;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Company\Services\CompanyCapabilityService;
use App\Domains\Contracts\InventoryOperations;
use App\Domains\Inventory\Services\CostResolver;
use App\Domains\Products\Services\ProductQuantityService;
use App\Domains\Products\Services\ProductUnitService;
use App\Models\Company;
use App\Models\Product;
use App\Models\User;
use App\Models\WarehouseTransfer;
use App\Models\WarehouseTransferCancellation;
use App\Models\WarehouseTransferCancellationItem;
use App\Models\WarehouseTransferItem;
use App\Models\WarehouseTransferReceipt;
use App\Models\WarehouseTransferReceiptItem;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TransferService
{
    public function __construct(
        private readonly AuthorizationService $authorization,
        private readonly CompanyCapabilityService $capabilities,
        private readonly InventoryOperations $inventory,
        private readonly CostResolver $costs,
        private readonly ProductQuantityService $quantities,
        private readonly ProductUnitService $units,
        private readonly TransferNotificationService $notifications,
    ) {}

    /**
     * Send stock to a retail company.
     *
     * One action: the source is deducted, the destination inventory is
     * increased, and the destination is notified to confirm delivery.
     */
    public function send(User $actor, Company $source, Company $destination, array $data): WarehouseTransfer
    {
        $this->assertSource($actor, $source, 'warehouse.transfers.create');
        $this->assertDestination($source, $destination);

        $idempotencyKey = $data['idempotency_key'] ?? null;

        if ($idempotencyKey !== null) {
            $existing = WarehouseTransfer::outgoingForCompany($source->id)
                ->where('idempotency_key', $idempotencyKey)
                ->first();

            if ($existing !== null) {
                return $existing->load('items');
            }
        }

        $items = $data['items'] ?? [];

        if ($items === []) {
            throw ValidationException::withMessages(['items' => 'Add at least one product to the transfer.']);
        }

        $context = app(CompanyContext::class);
        $returnToCompany = $context->company();
        $returnRole = $returnToCompany
            ? app(\App\Domains\Company\Services\CompanyResolver::class)->roleFor($actor, $returnToCompany)
            : null;

        try {
            return DB::transaction(function () use ($actor, $source, $destination, $data, $items, $idempotencyKey, $context) {
                $transfer = WarehouseTransfer::create([
                    'organization_id' => $source->organization_id,
                    'source_company_id' => $source->id,
                    'destination_company_id' => $destination->id,
                    'transfer_number' => $this->nextNumber($source),
                    'status' => WarehouseTransfer::STATUS_SENT,
                    'idempotency_key' => $idempotencyKey,
                    'notes' => $data['notes'] ?? null,
                    'created_by' => $actor->id,
                    'dispatched_by' => $actor->id,
                    'dispatched_at' => now(),
                ]);

                $total = 0.0;

                $receipt = WarehouseTransferReceipt::create([
                    'transfer_id' => $transfer->id,
                    'receipt_key' => "auto:{$transfer->id}",
                    'received_by' => $actor->id,
                    'received_at' => now(),
                    'notes' => 'Received automatically when stock was sent',
                ]);

                foreach (array_values($items) as $index => $row) {
                    $product = Product::withArchived()->findOrFail((int) $row['source_product_id']);

                    if ((int) $product->company_id !== (int) $source->id || $product->archived_at !== null) {
                        throw ValidationException::withMessages([
                            'items' => "Line {$index}: the product is not available in the source company.",
                        ]);
                    }

                    $normalized = $this->quantities->normalize(
                        $product,
                        (float) ($row['quantity'] ?? 0),
                        $row['unit_key'] ?? null,
                    );

                    $unitCost = isset($row['transfer_unit_cost']) && $row['transfer_unit_cost'] !== ''
                        ? (float) $row['transfer_unit_cost']
                        : $this->costs->unitCost($product);

                    if ($unitCost === null || $unitCost < 0) {
                        throw ValidationException::withMessages([
                            'items' => "Line {$index}: a transfer unit cost is required.",
                        ]);
                    }

                    $quantity = $normalized['stock_quantity'];

                    $available = (float) Product::forCompany($source->id)->find($product->id)->stock_quantity;

                    if ($quantity > $available) {
                        throw ValidationException::withMessages([
                            'items' => "Only {$available} units of {$product->name} are available.",
                        ]);
                    }

                    $stockUnitId = $product->base_unit_id ?: 'piece';

                    $item = $transfer->items()->create([
                        'line_number' => $index + 1,
                        'source_product_id' => $product->id,
                        'product_name' => $product->name,
                        'source_sku' => $product->sku,
                        'source_unit_id' => $stockUnitId,
                        'source_unit_name' => $this->units->resolveDisplayUnit($stockUnitId),
                        'quantity_requested' => $quantity,
                        'quantity_dispatched' => $quantity,
                        'quantity_received' => $quantity,
                        'entered_quantity' => $normalized['entered_quantity'],
                        'entered_unit_key' => $normalized['entered_unit_key'],
                        'entered_unit_id' => $normalized['entered_unit_id'],
                        'entered_unit_name' => $normalized['entered_unit_name'],
                        'conversion_factor' => $normalized['conversion_factor'],
                        'stock_unit_id' => $normalized['stock_unit_id'],
                        'stock_unit_name' => $this->units->resolveDisplayUnit($normalized['stock_unit_id']),
                        'transfer_unit_cost' => $unitCost,
                    ]);

                    $out = $this->inventory->recordTransferOut(
                        productId: (int) $product->id,
                        quantity: $quantity,
                        transferId: (int) $transfer->id,
                        transferItemId: (int) $item->id,
                        unitCost: $unitCost,
                        reference: $transfer->transfer_number,
                        notes: 'Stock sent to '.$destination->name,
                        user: $actor->username,
                    );

                    $item->update(['source_inventory_transaction_id' => $out->id]);

                    // Destination products are company-owned, so create them
                    // with the receiving company as the active context.
                    $context->set($destination, collect([$destination]), CompanyRole::Admin);

                    $destinationProduct = $this->destinationProduct($actor, $product, $destination, $unitCost);

                    $destinationUnitId = $destinationProduct->base_unit_id ?: 'piece';

                    // Source and destination keep independent products, so the
                    // stock quantity must be converted into the destination's
                    // own stock unit using the central unit service.
                    $factor = $this->units->conversionFactor($stockUnitId, $destinationUnitId);

                    if ($factor === null) {
                        throw ValidationException::withMessages([
                            'items' => "Line {$index}: {$product->name} uses {$this->units->resolveDisplayUnit($stockUnitId)}, which cannot be converted to the destination unit {$this->units->resolveDisplayUnit($destinationUnitId)}.",
                        ]);
                    }

                    $destinationQuantity = round($quantity * $factor, 4);
                    $destinationUnitCost = $factor > 0 ? round($unitCost / $factor, 6) : $unitCost;

                    $in = $this->inventory->recordTransferIn(
                        productId: (int) $destinationProduct->id,
                        quantity: $destinationQuantity,
                        unitCost: $destinationUnitCost,
                        transferId: (int) $transfer->id,
                        transferItemId: (int) $item->id,
                        receiptId: (int) $receipt->id,
                        reference: $transfer->transfer_number,
                        notes: 'Stock received from '.$source->name,
                        user: $actor->username,
                        idempotencyKey: "transfer-in:{$transfer->id}:{$item->id}",
                    );

                    WarehouseTransferReceiptItem::create([
                        'receipt_id' => $receipt->id,
                        'transfer_item_id' => $item->id,
                        'quantity_received' => $destinationQuantity,
                        'destination_quantity_received' => $destinationQuantity,
                        'destination_unit_factor' => $factor,
                        'destination_unit_cost' => $destinationUnitCost,
                        'destination_inventory_transaction_id' => $in->id,
                    ]);

                    $item->update([
                        'destination_product_id' => $destinationProduct->id,
                        'destination_unit_id' => $destinationUnitId,
                        'destination_unit_name' => $this->units->resolveDisplayUnit($destinationUnitId),
                        'destination_unit_factor' => $factor,
                        'destination_unit_cost' => $destinationUnitCost,
                    ]);

                    $total += $quantity * $unitCost;
                }

                $transfer->update(['total_transfer_value' => round($total, 2)]);

                $fresh = $transfer->fresh('items');

                $this->afterCommit(fn () => $this->notifications->transferEvent(
                    $fresh,
                    'stock_received',
                    'Stock received',
                    'Stock from '.$source->name.' was added to your inventory. Please confirm.',
                    'warehouse.transfers.view',
                    $destination->id,
                ));

                return $fresh;
            });
        } finally {
            $context->set(
                $returnToCompany,
                $returnToCompany ? collect([$returnToCompany]) : collect(),
                $returnRole,
            );
        }
    }

    public function confirm(User $actor, WarehouseTransfer $transfer): WarehouseTransfer
    {
        abort_unless(
            (int) app(CompanyContext::class)->id() === (int) $transfer->destination_company_id
            && $this->authorization->companyAllows($actor, $transfer->destinationCompany, 'warehouse.transfers.receive'),
            403,
            'You cannot confirm this transfer.',
        );

        return DB::transaction(function () use ($actor, $transfer) {
            $locked = WarehouseTransfer::lockForUpdate()->findOrFail($transfer->id);

            if ($locked->status === WarehouseTransfer::STATUS_CONFIRMED) {
                return $locked;
            }

            $locked->update([
                'status' => WarehouseTransfer::STATUS_CONFIRMED,
                'confirmed_by' => $actor->id,
                'confirmed_at' => now(),
            ]);

            $fresh = $locked->fresh();

            $this->afterCommit(fn () => $this->notifications->transferEvent(
                $fresh,
                'stock_confirmed',
                'Stock confirmed',
                $actor->name.' confirmed the stock received from '.$fresh->sourceCompany->name.'.',
                'warehouse.transfers.view',
                $fresh->source_company_id,
            ));

            return $fresh;
        });
    }

    public function cancel(User $actor, WarehouseTransfer $transfer, string $reason): WarehouseTransfer
    {
        $this->assertSource($actor, $transfer->sourceCompany, 'warehouse.transfers.cancel');

        $context = app(CompanyContext::class);
        $returnToCompany = $context->company();
        $returnRole = $returnToCompany
            ? app(\App\Domains\Company\Services\CompanyResolver::class)->roleFor($actor, $returnToCompany)
            : null;

        try {
            return DB::transaction(function () use ($actor, $transfer, $reason, $context) {
                $locked = WarehouseTransfer::lockForUpdate()->findOrFail($transfer->id);

                if ($locked->status === WarehouseTransfer::STATUS_CANCELLED) {
                    return $locked->load('items');
                }

                if ($locked->status === WarehouseTransfer::STATUS_CONFIRMED) {
                    throw ValidationException::withMessages([
                        'transfer' => 'A confirmed transfer cannot be reversed from here.',
                    ]);
                }

                $cancellation = WarehouseTransferCancellation::create([
                    'transfer_id' => $locked->id,
                    'cancellation_key' => 'cancel:'.$locked->id,
                    'cancelled_by' => $actor->id,
                    'cancelled_at' => now(),
                    'reason' => $reason,
                ]);

                foreach ($locked->items()->lockForUpdate()->get() as $item) {
                    $quantity = (float) $item->quantity_dispatched;
                    $cost = (float) $item->transfer_unit_cost;

                    // Remove the stock that was added to the destination, in the
                    // destination product's own stock unit.
                    if ($quantity > 0 && $item->destination_product_id !== null) {
                        $context->set($locked->destinationCompany, collect([$locked->destinationCompany]), CompanyRole::Admin);

                        $destinationQuantity = $item->destinationQuantity();

                        $this->inventory->recordAdjustment(
                            productId: (int) $item->destination_product_id,
                            quantity: -$destinationQuantity,
                            type: 'adjustment',
                            reference: $locked->transfer_number,
                            notes: 'Transfer reversed back to source',
                            referenceType: 'warehouse_transfer',
                            referenceId: (int) $locked->id,
                            unitCost: $item->destination_unit_cost !== null ? (float) $item->destination_unit_cost : $cost,
                            user: $actor->username,
                            idempotencyKey: "transfer-reverse-destination:{$locked->id}:{$item->id}",
                        );
                    }

                    // Restore the source stock at the original transfer cost.
                    $context->set($locked->sourceCompany, collect([$locked->sourceCompany]), CompanyRole::Admin);

                    $transaction = $quantity > 0
                        ? $this->inventory->recordTransferCancel(
                            productId: (int) $item->source_product_id,
                            quantity: $quantity,
                            unitCost: $cost,
                            transferId: (int) $locked->id,
                            transferItemId: (int) $item->id,
                            reference: $locked->transfer_number,
                            notes: 'Transfer reversed',
                            user: $actor->username,
                            idempotencyKey: "transfer-cancel:{$locked->id}:{$item->id}",
                        )
                        : null;

                    WarehouseTransferCancellationItem::create([
                        'cancellation_id' => $cancellation->id,
                        'transfer_item_id' => $item->id,
                        'quantity_cancelled' => $quantity,
                        'original_transfer_unit_cost' => $cost,
                        'source_inventory_transaction_id' => $transaction?->id,
                    ]);
                }

                $locked->update([
                    'status' => WarehouseTransfer::STATUS_CANCELLED,
                    'cancelled_by' => $actor->id,
                    'cancelled_at' => now(),
                ]);

                return $locked->fresh('items');
            });
        } finally {
            $context->set(
                $returnToCompany,
                $returnToCompany ? collect([$returnToCompany]) : collect(),
                $returnRole,
            );
        }
    }

    public function summary(Company $company): array
    {
        return [
            'outgoing' => WarehouseTransfer::outgoingForCompany($company->id)->count(),
            'incoming' => WarehouseTransfer::incomingForCompany($company->id)->count(),
            'sent' => WarehouseTransfer::forCompany($company->id)
                ->where('status', WarehouseTransfer::STATUS_SENT)->count(),
            'confirmed' => WarehouseTransfer::forCompany($company->id)
                ->where('status', WarehouseTransfer::STATUS_CONFIRMED)->count(),
            'cancelled' => WarehouseTransfer::forCompany($company->id)
                ->where('status', WarehouseTransfer::STATUS_CANCELLED)->count(),
        ];
    }

    /**
     * Find or create the destination product for a sent line. Products remain
     * company-owned, so a missing SKU is created in the receiving company.
     */
    private function destinationProduct(User $actor, Product $sourceProduct, Company $destination, float $unitCost): Product
    {
        $product = Product::forCompany($destination->id)
            ->where('sku', $sourceProduct->sku)
            ->first();

        if ($product !== null) {
            return $product;
        }

        $sku = $sourceProduct->sku;
        $suffix = 2;

        while (Product::forCompany($destination->id)->where('sku', $sku)->exists()) {
            $sku = $sourceProduct->sku.'-'.$suffix++;
        }

        $product = Product::create([
            'organization_id' => $destination->organization_id,
            'company_id' => $destination->id,
            'name' => $sourceProduct->name,
            'sku' => $sku,
            'base_unit_id' => $sourceProduct->base_unit_id ?: 'piece',
            'track_inventory' => true,
            'stock_quantity' => 0,
            'default_purchase_cost' => $unitCost,
            'created_by' => $actor->username,
        ]);

        $product->sellingUnits()->create([
            'name' => $this->units->resolveDisplayUnit($sourceProduct->base_unit_id),
            'unit_id' => $sourceProduct->base_unit_id ?: 'piece',
            'quantity' => 1,
            'sale_price' => 0,
            'is_default' => true,
        ]);

        return $product;
    }

    private function assertSource(User $actor, Company $source, string $permission): void
    {
        abort_unless($source->status === 'active' && ! $source->trashed(), 422, 'The source company is not active.');
        abort_unless((int) app(CompanyContext::class)->id() === (int) $source->id, 403, 'The source company is not active.');
        abort_unless($source->business_type === 'warehouse', 403, 'Only a Warehouse company can send stock.');
        abort_unless(
            $this->capabilities->isEnabled($source, 'warehouse.core')
            && $this->authorization->companyAllows($actor, $source, $permission),
            403,
            'You do not have source transfer access.',
        );
    }

    private function assertDestination(Company $source, Company $destination): void
    {
        abort_unless($destination->status === 'active' && ! $destination->trashed(), 422, 'The destination company is not active.');
        abort_unless($destination->business_type === 'retail', 422, 'The destination must be a Retail company.');
        abort_unless((int) $destination->organization_id === (int) $source->organization_id, 422, 'Transfers must stay within one organization.');
        abort_if((int) $destination->id === (int) $source->id, 422, 'Source and destination companies must differ.');
    }

    private function nextNumber(Company $source): string
    {
        $prefix = 'TRF-'.now()->format('Ymd').'-';
        $count = WarehouseTransfer::outgoingForCompany($source->id)
            ->where('transfer_number', 'like', $prefix.'%')
            ->count() + 1;

        return $prefix.str_pad((string) $count, 4, '0', STR_PAD_LEFT);
    }

    private function afterCommit(callable $callback): void
    {
        if (DB::transactionLevel() > 0) {
            DB::afterCommit($callback);
            return;
        }

        $callback();
    }
}
