<?php

namespace App\Policies\Lifecycle;

use App\Contracts\Lifecycle\Deletable;
use App\Contracts\Lifecycle\PermanentDeletable;
use App\Contracts\Lifecycle\PreparesPermanentDelete;
use App\Contracts\Lifecycle\Restorable;
use App\Domains\Inventory\Services\InventoryService;
use App\Models\FinancialTransaction;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Auth\User;

class SalePolicy implements Deletable, PermanentDeletable, PreparesPermanentDelete, Restorable
{
    public function __construct(
        private readonly InventoryService $inventoryService,
        private readonly \App\Domains\Ledger\CashLedgerService $ledger,
        private readonly \App\Domains\Commission\Services\CommissionService $commissions,
    ) {}

    // ─── Delete ────────────────────────────────────────────────

    public function canDelete(Model $record): void
    {
        throw_if($record->trashed(), 'Sale is already deleted.');

        $hasReturns = \App\Models\InventoryTransaction::where('reference', $record->invoice_number)
            ->where('type', 'sale-return')
            ->exists();

        throw_if($hasReturns,
            'Cannot delete: a return references this sale. Delete the return first.');
    }

    public function previewImpact(Model $record): array
    {
        $items = $record->items->map(fn($i) => [
            'product' => $i->product_name,
            'qty_added_back' => $i->base_quantity,
        ]);

        return [
            'type' => 'sale',
            'name' => $record->invoice_number,
            'inventory' => $items,
            'customer_balance' => $record->customer
                ? "Reduced by Rs. " . number_format($record->grand_total)
                : null,
            'records' => [
                "Invoice {$record->invoice_number} moved to Recycle Bin.",
                'Inventory will be added back.',
                'Payment will be reversed.',
                'Customer balance will be updated.',
                'Financial transaction will be reversed.',
                'Audit log will be recorded.',
            ],
        ];
    }

    public function executeDelete(Model $record, User $user): void
    {
        // Reverse inventory for each sale item
        foreach ($record->items as $item) {
            $this->inventoryService->recordAdjustment(
                productId: $item->product_id,
                quantity: $item->base_quantity,
                reference: 'REV-' . $record->invoice_number,
                notes: 'Reversal of deleted sale',
                user: $user->name ?? 'System',
            );
        }

        // Reverse customer balance
        if ($record->customer) {
            $record->customer->decrement('current_balance', $record->grand_total);
        }

        // Reverse every cash row attached to this sale (initial receipt and collections)
        $this->ledger->reverseForDocument(
            'linked_sale_id',
            $record->id,
            $record->customer,
            'Sale deleted',
            $user->name ?? 'System',
        );

        // Remove the financial transaction that was created with the sale
        FinancialTransaction::where('linked_sale_id', $record->id)
            ->where('type', 'invoice')
            ->delete();

        $this->commissions->syncSaleCommission(
            $record,
            'sale-cancelled:' . $record->id . ':' . now()->timestamp,
            true,
        );
    }

    // ─── Restore ───────────────────────────────────────────────

    public function canRestore(Model $record): void
    {
        throw_if(!$record->trashed(), 'Sale is not deleted.');
    }

    public function executeRestore(Model $record, User $user): void
    {
        // Re-apply inventory deduction
        foreach ($record->items as $item) {
            $this->inventoryService->recordAdjustment(
                productId: $item->product_id,
                quantity: -$item->base_quantity,
                reference: 'RESTORE-' . $record->invoice_number,
                notes: 'Restore of deleted sale',
                user: $user->name ?? 'System',
            );
        }

        // Re-apply customer balance
        if ($record->customer) {
            $record->customer->increment('current_balance', $record->grand_total);
        }

        // Re-post the cash rows that the deletion reversed
        $this->ledger->repostForDocument(
            'linked_sale_id',
            $record->id,
            $record->customer,
            $user->name ?? 'System',
        );

        // Re-create the financial transaction
        if ($record->customer) {
            FinancialTransaction::create([
                'contact_id' => $record->customer->id,
                'direction' => 'in',
                'type' => 'invoice',
                'date' => $record->date,
                'amount' => $record->grand_total,
                'method' => 'invoice',
                'reference' => $record->invoice_number,
                'description' => "Sale: {$record->invoice_number} (restored)",
                'linked_sale_id' => $record->id,
                'created_by' => $user->name ?? 'System',
            ]);
        }

        $this->commissions->syncSaleCommission(
            $record,
            'sale-restored:' . $record->id . ':' . now()->timestamp,
        );
    }

    public function canPermanentDelete(Model $record): void
    {
        throw_if(
            \App\Models\CommissionEntry::where('sale_id', $record->id)->exists(),
            'Cannot permanently delete: commission history references this sale.',
        );
    }

    /**
     * Detach the cash ledger from a sale that is about to disappear.
     *
     * The ledger rows are history and are never deleted or edited in their
     * amounts; only the foreign-key reference is cleared (source_type and
     * source_id still record where the money came from). Without this the
     * NO ACTION foreign key refuses the delete.
     */
    public function preparePermanentDelete(Model $record, User $user): void
    {
        FinancialTransaction::where('linked_sale_id', $record->id)
            ->update(['linked_sale_id' => null]);
    }
}