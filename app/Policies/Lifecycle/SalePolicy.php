<?php

namespace App\Policies\Lifecycle;

use App\Contracts\Lifecycle\Deletable;
use App\Contracts\Lifecycle\PermanentDeletable;
use App\Contracts\Lifecycle\Restorable;
use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Ledger\PartyBalance;
use App\Models\FinancialTransaction;
use App\Models\ReturnModel;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Auth\User;

class SalePolicy implements Deletable, Restorable, PermanentDeletable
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

        // Canonical returns reference the sale by id; the inventory reference
        // is the return number, not the invoice number, so the sale document
        // itself must be checked.
        $hasReturns = ReturnModel::where('reference_type', 'sale')
            ->where('reference_id', $record->id)
            ->whereNotIn('status', ['reversed', 'cancelled'])
            ->exists();

        throw_if($hasReturns,
            'Cannot delete: a return references this sale. Reverse the return first.');

        throw_if((float) $record->return_total > 0,
            'Cannot delete: return amounts are still applied to this sale.');

        // Legacy returns created a RET- sale instead of a return document.
        $hasLegacyReturns = \App\Models\InventoryTransaction::where('reference', $record->invoice_number)
            ->where('type', 'sale-return')
            ->exists();

        throw_if($hasLegacyReturns,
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
                'Cash movements will be reversed.',
                'Customer balance will be updated.',
                'The invoice ledger memo is kept for traceability.',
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

        // Reverse customer balance through the single balance owner.
        if ($record->customer) {
            PartyBalance::apply($record->customer, -(float) $record->grand_total);
        }

        // Reverse every cash row attached to this sale (initial receipt and collections)
        $this->ledger->reverseForDocument(
            'linked_sale_id',
            $record->id,
            $record->customer,
            'Sale deleted',
            $user->name ?? 'System',
        );

        // The invoice memo is history, not cash: it is kept (and excluded from
        // cash/party reports) so a restore never has to recreate it.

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
            PartyBalance::apply($record->customer, (float) $record->grand_total);
        }

        // Re-post the cash rows that the deletion reversed
        $this->ledger->repostForDocument(
            'linked_sale_id',
            $record->id,
            $record->customer,
            $user->name ?? 'System',
        );

        // Only for sales whose memo was deleted by older code. The event key
        // makes this idempotent across repeated restores.
        if ($record->customer && ! FinancialTransaction::where('event_key', 'sale-invoice:' . $record->id)->exists()) {
            FinancialTransaction::create([
                'contact_id' => $record->customer->id,
                'direction' => 'in',
                'type' => 'invoice',
                'date' => $record->date,
                'amount' => $record->grand_total,
                'method' => 'cash',
                'reference' => $record->invoice_number,
                'description' => "Sale: {$record->invoice_number} (restored)",
                'linked_sale_id' => $record->id,
                'source_type' => 'sale',
                'source_id' => $record->id,
                'event_key' => 'sale-invoice:' . $record->id,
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
}