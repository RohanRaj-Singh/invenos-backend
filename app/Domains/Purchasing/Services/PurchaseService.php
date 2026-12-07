<?php

namespace App\Domains\Purchasing\Services;

use App\Domains\Products\Services\ProductUnitService;
use App\Domains\Purchasing\DTOs\CreatePurchaseData;
use App\Domains\Purchasing\Exceptions\PurchaseCheckoutConflictException;
use App\Domains\Company\CompanyContext;
use App\Models\Contact;
use App\Domains\Inventory\Services\InventoryService;
use App\Models\Product;
use App\Models\PurchaseBill;
use App\Models\PurchaseBillItem;
use App\Models\FinancialTransaction;
use Illuminate\Database\QueryException;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PurchaseService
{
    public function __construct(
        private readonly InventoryService $inventoryService,
        private readonly ProductUnitService $productUnitService,
        private readonly PurchaseCheckoutFingerprintService $checkoutFingerprint,
    ) {}

    public function search(string $query = '', ?int $supplierId = null, ?string $status = null, string $dateFrom = '', string $dateTo = '', int $perPage = 25): LengthAwarePaginator
    {
        $q = PurchaseBill::with('supplier')->withCount('items');

        if ($query) {
            $q->where(function ($q) use ($query) {
                $q->where('invoice_ref', 'like', "%{$query}%")
                  ->orWhere('supplier_name', 'like', "%{$query}%");
            });
        }

        if ($supplierId) {
            $q->where('supplier_id', $supplierId);
        }

        if ($status && $status !== 'all') {
            $q->where('status', $status);
        }

        if ($dateFrom) {
            $q->whereDate('date', '>=', $dateFrom);
        }

        if ($dateTo) {
            $q->whereDate('date', '<=', $dateTo);
        }

        return $q->orderBy('created_at', 'desc')->paginate($perPage);
    }

    public function create(CreatePurchaseData $data, ?string $checkoutKey = null): PurchaseBill
    {
        if (empty($data->items)) {
            throw new \InvalidArgumentException('Purchase must have at least one item.');
        }

        $company = app(CompanyContext::class)->requireCompany();
        $fingerprint = $checkoutKey !== null
            ? $this->checkoutFingerprint->fromData($data)
            : null;

        if ($checkoutKey !== null) {
            $existing = PurchaseBill::forCompany($company->id)
                ->withTrashed()
                ->where('checkout_key', $checkoutKey)
                ->first();

            if ($existing) {
                return $this->replayCheckout($existing, $fingerprint);
            }
        }

        try {
            $bill = $this->createBill($data, $checkoutKey, $fingerprint);

            return $bill;
        } catch (QueryException $e) {
            if ($checkoutKey === null || ! $this->isCheckoutKeyViolation($e)) {
                throw $e;
            }

            $existing = PurchaseBill::forCompany($company->id)
                ->withTrashed()
                ->where('checkout_key', $checkoutKey)
                ->first();

            if (! $existing) {
                throw $e;
            }

            return $this->replayCheckout($existing, $fingerprint);
        }
    }

    private function createBill(CreatePurchaseData $data, ?string $checkoutKey, ?string $fingerprint): PurchaseBill
    {
        return DB::transaction(function () use ($data, $checkoutKey, $fingerprint) {
            $supplier = Contact::lockForUpdate()->findOrFail($data->supplierId);
            if (!in_array('supplier', $supplier->roles ?? [])) {
                throw new \InvalidArgumentException('Contact must have the supplier role.');
            }

            foreach ($data->items as $itemData) {
                $product = Product::withArchived()->lockForUpdate()->findOrFail($itemData->productId);

                // Archived products are hidden from the purchase picker; reject a crafted request too.
                if ($product->isArchived()) {
                    throw ValidationException::withMessages([
                        'items' => "'{$product->name}' is archived and can't be added to a new purchase.",
                    ]);
                }

                $baseQuantity = $itemData->purchasePackQty * $itemData->purchaseQuantity;
                if ($baseQuantity <= 0) {
                    throw new \InvalidArgumentException("Invalid quantity for product '{$product->name}'.");
                }
                if ($itemData->unitCost < 0) {
                    throw new \InvalidArgumentException("Unit cost cannot be negative for '{$product->name}'.");
                }
            }

            // The subtotal is the sum of the discounted line totals. Per-line
            // discounts were previously stored on the item but never applied to
            // the money, so a discounted line still cost full price on the bill.
            $subtotal = 0.0;
            foreach ($data->items as $item) {
                $gross = round((float) $item->unitCost * (float) $item->purchaseQuantity, 2);
                $flat = min(max(0, (float) $item->discountAmount), $gross);
                $pct = round($gross * ((float) ($item->discountPct ?? 0) / 100), 2);
                $subtotal += round($gross - min(round($pct + $flat, 2), $gross), 2);
            }
            $subtotal = round($subtotal, 2);

            $discount = (float) ($data->discount ?? 0);
            if ($discount < 0 || $discount > $subtotal) {
                throw ValidationException::withMessages([
                    'discount' => 'The purchase discount cannot be greater than the subtotal.',
                ]);
            }

            $totalAmount = round(max(0, $subtotal - $discount), 2);

            // Tendered money is not a payable: only the applied amount settles
            // the bill. Change is returned and never counted as a payment.
            $tendered = (float) ($data->amountTendered ?? $data->amountPaid);
            if (! is_finite($tendered) || $tendered < 0) {
                throw ValidationException::withMessages([
                    'amount_paid' => 'The payment amount must be zero or greater.',
                ]);
            }

            $amountApplied = round(min($tendered, $totalAmount), 2);
            $changeAmount = round(max(0, $tendered - $totalAmount), 2);
            $outstanding = round(max(0, $totalAmount - $amountApplied), 2);
            $paymentStatus = $outstanding <= 0 ? 'paid' : ($amountApplied > 0 ? 'partial' : 'unpaid');

            $bill = PurchaseBill::create([
                'invoice_ref' => $data->invoiceRef,
                'checkout_key' => $checkoutKey,
                'checkout_fingerprint' => $fingerprint,
                'supplier_id' => $data->supplierId,
                'supplier_name' => $supplier->name,
                'date' => $data->date,
                'subtotal' => $subtotal,
                'discount' => $discount,
                'total_amount' => $totalAmount,
                'amount_paid' => $amountApplied,
                'amount_tendered' => $tendered,
                'change_amount' => $changeAmount,
                'outstanding_balance' => $outstanding,
                'payment_status' => $paymentStatus,
                'status' => $data->status,
                'notes' => $data->notes,
                'created_by' => $data->createdBy,
            ]);

            foreach ($data->items as $itemData) {
                // Already rejected above if archived — just load it here.
                $product = Product::withArchived()->lockForUpdate()->findOrFail($itemData->productId);
                app(\App\Domains\Inventory\Services\CompanyStockService::class)->hydrate($product);
                $baseQuantity = $itemData->purchasePackQty * $itemData->purchaseQuantity;

                // Resolve pack display name through ProductUnitService so raw unit_ids
                // like 'kg' become 'Kilogram (kg)', and display names pass through.
                $purchaseUnit = $this->productUnitService->resolvePurchaseUnit($product);
                $packName = $this->productUnitService->resolveDisplayUnit(
                    $itemData->packName ?: $purchaseUnit['name']
                );

                $unitName = $this->productUnitService->resolveDisplayUnit($product->base_unit_id);

                // `unit_cost` is per purchase pack; inventory is held in base units.
                $packQty = (float) $itemData->purchasePackQty;
                $costPerBase = $packQty > 0 ? ((float) $itemData->unitCost / $packQty) : null;

                // The line total is the gross cost less whatever discount the
                // line carries, and never below zero.
                $grossCost = round((float) $itemData->unitCost * (float) $itemData->purchaseQuantity, 2);
                $flatDiscount = min(max(0, (float) $itemData->discountAmount), $grossCost);
                $pctDiscount = round($grossCost * ((float) ($itemData->discountPct ?? 0) / 100), 2);
                $lineTotal = round($grossCost - min(round($pctDiscount + $flatDiscount, 2), $grossCost), 2);

                PurchaseBillItem::create([
                    'purchase_bill_id' => $bill->id,
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'base_unit_id' => $product->base_unit_id,
                    'base_unit_name' => $unitName,
                    'purchase_pack_name' => $packName,
                    'purchase_pack_qty' => $itemData->purchasePackQty,
                    'purchase_quantity' => $itemData->purchaseQuantity,
                    'unit_cost' => $itemData->unitCost,
                    'unit_cost_base' => $costPerBase,
                    'total_cost' => $lineTotal,
                    'discount_pct' => $itemData->discountPct,
                    'discount_amount' => $flatDiscount,
                ]);

                // Inventory owns stock-cost state. Purchasing supplies the
                // receipt values; it does not update product cost fields.
                app(\App\Domains\Inventory\Services\InventoryService::class)->applyPurchaseCost(
                    product: $product,
                    costPerBase: $costPerBase,
                    baseQuantity: (float) $baseQuantity,
                    unitCost: (float) $itemData->unitCost,
                );

                $this->inventoryService->recordPurchase(
                    productId: $product->id,
                    quantity: (float) $baseQuantity,
                    packagingName: $itemData->packName,
                    packagingQuantity: (float) $itemData->purchasePackQty,
                    reference: $data->invoiceRef,
                    notes: "Purchase from {$supplier->name}",
                    user: $data->createdBy,
                    referenceId: $bill->id,
                    unitCost: $costPerBase,
                    documentDate: $data->date,
                );
            }

            // The bill raises the payable by the applied amount actually owed;
            // any returned change is not a payable.
            \App\Domains\Ledger\PartyBalance::apply($supplier, $totalAmount);

            $ledger = app(\App\Domains\Ledger\CashLedgerService::class);

            if ($amountApplied > 0) {
                $ledger->record([
                    'contact_id' => $supplier->id,
                    'direction' => 'out',
                    'type' => 'payout',
                    'date' => $data->date,
                    'amount' => $amountApplied,
                    'method' => $data->paymentMethod ?: 'cash',
                    'reference' => 'PAY-' . $data->invoiceRef,
                    'description' => "Initial payment for {$data->invoiceRef}",
                    'linked_purchase_id' => $bill->id,
                    'source_type' => 'purchase_bill',
                    'source_id' => $bill->id,
                    'event_key' => 'purchase-initial:' . $bill->id,
                    'created_by' => $data->createdBy,
                ]);

                \App\Domains\Ledger\PartyBalance::applyCash($supplier, 'payout', $amountApplied);
            }

            // Invoice memo — not cash.
            if ($totalAmount > 0) {
                $ledger->record([
                    'contact_id' => $supplier->id,
                    'direction' => 'out',
                    'type' => 'invoice',
                    'date' => $data->date,
                    'amount' => $totalAmount,
                    'method' => $data->paymentMethod,
                    'reference' => $data->invoiceRef,
                    'description' => "Purchase: {$data->invoiceRef}",
                    'linked_purchase_id' => $bill->id,
                    'source_type' => 'purchase_bill',
                    'source_id' => $bill->id,
                    'event_key' => 'purchase-invoice:' . $bill->id,
                    'created_by' => $data->createdBy,
                ]);
            }

            DB::afterCommit(fn () => event(new \App\Events\PurchaseReceived(
                (int) $bill->id,
                (int) app(\App\Domains\Company\CompanyContext::class)->requireCompany()->id,
            )));

            return $bill->load('items', 'supplier');
        });
    }

    /**
     * A retried submit must return the first bill untouched. If the key was
     * reused for different contents the operator needs to know, not a silent
     * success.
     */
    private function replayCheckout(PurchaseBill $bill, ?string $fingerprint): PurchaseBill
    {
        if ($bill->trashed()
            || $fingerprint === null
            || ! hash_equals((string) $bill->checkout_fingerprint, $fingerprint)) {
            throw new PurchaseCheckoutConflictException(
                'This purchase intent was already used with different contents.'
            );
        }

        return $bill->load('items', 'supplier');
    }

    private function isCheckoutKeyViolation(QueryException $e): bool
    {
        $message = $e->getMessage();

        return $e->getCode() === '23000'
            && (str_contains($message, 'purchase_bills_company_checkout_key_unique')
                || (str_contains($message, 'checkout_key') && str_contains(strtolower($message), 'duplicate')));
    }

    public function get(int $id): PurchaseBill
    {
        return PurchaseBill::with('items', 'supplier')->findOrFail($id);
    }

    public function delete(int $id): ?bool
    {
        $bill = PurchaseBill::findOrFail($id);
        app(\App\Services\Lifecycle\RecordLifecycleService::class)->delete(
            $bill,
            request('reason', 'Deleted via service'),
            \Illuminate\Support\Facades\Auth::user() ?? \App\Models\User::first(),
        );
        return true;
    }

    public function restore(int $id): PurchaseBill
    {
        $bill = PurchaseBill::withTrashed()->findOrFail($id);
        app(\App\Services\Lifecycle\RecordLifecycleService::class)->restore(
            $bill,
            \Illuminate\Support\Facades\Auth::user() ?? \App\Models\User::first(),
        );
        return $bill->fresh();
    }

    private function recalculateStatus(Product $product): void
    {
        if ($product->stock_quantity <= 0) {
            $product->status = 'out-of-stock';
        } elseif ($product->stock_quantity <= $product->low_stock_threshold) {
            $product->status = 'low-stock';
        } else {
            $product->status = 'in-stock';
        }
        $product->save();
    }
}
