<?php

namespace App\Policies\Lifecycle;

use App\Contracts\Lifecycle\Deletable;
use App\Contracts\Lifecycle\PermanentDeletable;
use App\Contracts\Lifecycle\Restorable;
use App\Domains\Inventory\Services\InventoryService;
use App\Models\FinancialTransaction;
use App\Models\InventoryTransaction;
use App\Models\ReturnModel;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Auth\User;

class PurchasePolicy implements Deletable, Restorable, PermanentDeletable
{
    public function __construct(
        private readonly InventoryService $inventoryService,
        private readonly \App\Domains\Ledger\CashLedgerService $ledger,
    ) {}

    // ─── Delete ────────────────────────────────────────────────

    public function canDelete(Model $record): void
    {
        $blocker = $this->deletionBlocker($record);

        if ($blocker !== null) {
            throw new \InvalidArgumentException($blocker);
        }
    }

    /**
     * Return a user-facing reason when ordinary purchase deletion is unsafe,
     * or null when the purchase's inventory effects can be reversed safely.
     *
     * The check is intentionally conservative. Weighted-average stock cannot
     * identify which purchase a later movement consumed.
     */
    public function deletionBlocker(Model $record): ?string
    {
        /** @var \App\Models\PurchaseBill $record */
        if ($record->trashed()) {
            return 'Purchase bill is already deleted.';
        }

        $hasReturns = ReturnModel::where('reference_type', 'purchase_bill')
            ->where('reference_id', $record->id)
            ->exists();

        if (! $hasReturns) {
            $hasReturns = InventoryTransaction::where('reference', $record->invoice_ref)
                ->where('type', 'purchase-return')
                ->exists();
        }

        if ($hasReturns) {
            return 'Cannot delete this purchase while an associated supplier return exists. Reverse or resolve the return first.';
        }

        $movements = InventoryTransaction::where('reference_type', 'purchase')
            ->where('reference_id', $record->id)
            ->get();

        if ($movements->isEmpty()) {
            // Legacy receipts may not have reference_type. Match the document
            // invoice only for purchase movements.
            $movements = InventoryTransaction::where('reference', $record->invoice_ref)
                ->where('type', 'purchase')
                ->get();
        }

        $lastMovementByProduct = $movements
            ->groupBy('product_id')
            ->map(fn ($productMovements) => (int) $productMovements->max('id'));

        foreach ($lastMovementByProduct as $productId => $lastMovementId) {
            $laterMovement = InventoryTransaction::where('product_id', (int) $productId)
                ->where('id', '>', $lastMovementId)
                ->exists();

            if ($laterMovement) {
                return 'Cannot delete this purchase because its inventory has already been used in later transactions. Use a supplier return or correction workflow instead.';
            }
        }

        return null;
    }

    public function previewImpact(Model $record): array
    {
        /** @var \App\Models\PurchaseBill $record */
        $items = $record->items->map(fn($i) => [
            'product' => $i->product_name,
            'qty_removed' => -($i->purchase_pack_qty * $i->purchase_quantity),
        ]);

        return [
            'type' => 'purchase',
            'name' => $record->invoice_ref,
            'inventory' => $items,
            'supplier_balance' => $record->supplier
                ? "Reduced by Rs. " . number_format($record->total_amount)
                : null,
            'records' => [
                "Purchase bill {$record->invoice_ref} moved to Recycle Bin.",
                'Inventory will be reduced (stock added by this purchase removed).',
                'Supplier balance will be updated.',
                'Financial transaction will be reversed.',
                'Audit log will be recorded.',
            ],
        ];
    }

    public function executeDelete(Model $record, User $user): void
    {
        /** @var \App\Models\PurchaseBill $record */
        // Reverse inventory: remove stock that was added by this purchase
        foreach ($record->items as $item) {
            $baseQuantity = $item->purchase_pack_qty * $item->purchase_quantity;
            $this->inventoryService->recordAdjustment(
                productId: $item->product_id,
                quantity: -$baseQuantity,
                reference: 'REV-' . $record->invoice_ref,
                notes: 'Reversal of deleted purchase',
                user: $user->name ?? 'System',
            );
        }

        // Reverse supplier balance (decrement without clamping — consistent with SalePolicy)
        if ($record->supplier && $record->total_amount > 0) {
            $record->supplier->decrement('current_balance', $record->total_amount);
        }

        // Reverse every cash row attached to this bill (initial payment and payouts)
        $this->ledger->reverseForDocument(
            'linked_purchase_id',
            $record->id,
            $record->supplier,
            'Purchase deleted',
            $user->name ?? 'System',
        );

        // Remove the financial transaction that was created with the purchase
        FinancialTransaction::where('reference', $record->invoice_ref)
            ->where('type', 'invoice')
            ->delete();
    }

    // ─── Restore ───────────────────────────────────────────────

    public function canRestore(Model $record): void
    {
        /** @var \App\Models\PurchaseBill $record */
        throw_if(!$record->trashed(), 'Purchase bill is not deleted.');
    }

    public function executeRestore(Model $record, User $user): void
    {
        /** @var \App\Models\PurchaseBill $record */
        // Re-apply inventory
        foreach ($record->items as $item) {
            $baseQuantity = $item->purchase_pack_qty * $item->purchase_quantity;
            $this->inventoryService->recordAdjustment(
                productId: $item->product_id,
                quantity: $baseQuantity,
                reference: 'RESTORE-' . $record->invoice_ref,
                notes: 'Restore of deleted purchase',
                user: $user->name ?? 'System',
            );
        }

        // Re-apply supplier balance (increment — consistent with SalePolicy)
        if ($record->supplier && $record->total_amount > 0) {
            $record->supplier->increment('current_balance', $record->total_amount);
        }

        // Re-post the cash rows that the deletion reversed
        $this->ledger->repostForDocument(
            'linked_purchase_id',
            $record->id,
            $record->supplier,
            $user->name ?? 'System',
        );

        // Re-create the financial transaction
        if ($record->supplier && $record->total_amount > 0) {
            FinancialTransaction::create([
                'contact_id' => $record->supplier->id,
                'direction' => 'out',
                'type' => 'invoice',
                'date' => $record->date,
                'amount' => $record->total_amount,
                'method' => 'invoice',
                'reference' => $record->invoice_ref,
                'description' => "Purchase: {$record->invoice_ref} (restored)",
                'created_by' => $user->name ?? 'System',
            ]);
        }
    }

    public function canPermanentDelete(Model $record): void
    {
        // Admin-only gate already applied in controller
    }
}