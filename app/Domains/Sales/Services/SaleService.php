<?php

namespace App\Domains\Sales\Services;

use App\Domains\Company\CompanyContext;
use App\Domains\Products\Services\ProductUnitService;
use App\Domains\Sales\Exceptions\CheckoutIdempotencyConflictException;
use App\Domains\Sales\DTOs\CreateSaleData;
use App\Models\Contact;
use App\Domains\Inventory\Services\InventoryService;
use App\Models\FinancialTransaction;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\DB;

class SaleService
{
    public function __construct(
        private readonly InventoryService $inventoryService,
        private readonly ProductUnitService $productUnitService,
        private readonly CheckoutFingerprintService $checkoutFingerprint,
    ) {}

    public function search(string $query = '', ?int $customerId = null, ?string $paymentStatus = null, string $dateFrom = '', string $dateTo = '', int $perPage = 25): LengthAwarePaginator
    {
        $q = Sale::with('customer')->withCount('items')->where('invoice_number', 'not like', 'RET-%');

        // Own-records vs company-wide access. Server-side, never a UI filter.
        $viewer = auth()->user();
        $viewerCompany = app(CompanyContext::class)->company();

        if ($viewer !== null && $viewerCompany !== null
            && ! app(\App\Domains\Authorization\AuthorizationService::class)->companyAllows($viewer, $viewerCompany, 'sales.view_all')) {
            $q->where(function ($scoped) use ($viewer) {
                $scoped->where('salesman_id', $viewer->id)->orWhere('cashier_id', $viewer->id);
            });
        }

        if ($query) {
            $raw = trim($query);
            $compact = preg_replace('/[^a-z0-9]/i', '', $raw);

            $q->where(function ($q) use ($raw, $compact) {
                $q->where('invoice_number', 'like', "%{$raw}%")
                  ->orWhere('customer_name', 'like', "%{$raw}%")
                  ->orWhere('payment_status', 'like', "%{$raw}%")
                  ->orWhere('source', 'like', "%{$raw}%")
                  ->orWhere('created_by', 'like', "%{$raw}%")
                  ->orWhere('date', 'like', "%{$raw}%")
                  ->orWhereRaw('CAST(subtotal AS CHAR) LIKE ?', ["%{$raw}%"])
                  ->orWhereRaw('CAST(discount AS CHAR) LIKE ?', ["%{$raw}%"])
                  ->orWhereRaw('CAST(grand_total AS CHAR) LIKE ?', ["%{$raw}%"])
                  ->orWhereRaw('CAST(amount_paid AS CHAR) LIKE ?', ["%{$raw}%"])
                  ->orWhereRaw('CAST(outstanding_balance AS CHAR) LIKE ?', ["%{$raw}%"]);

                // "INV 260831 2234" / "inv2608312234" both match INV-260831-2234
                if ($compact !== '') {
                    $q->orWhereRaw(
                        "REPLACE(REPLACE(REPLACE(invoice_number,'-',''),' ',''),'INV','') LIKE ?",
                        ["%{$compact}%"]
                    );
                }
            });
        }

        if ($customerId) {
            $q->where('customer_id', $customerId);
        }

        if ($paymentStatus && $paymentStatus !== 'all') {
            $q->where('payment_status', $paymentStatus);
        }

        if ($dateFrom) {
            $q->whereDate('date', '>=', $dateFrom);
        }

        if ($dateTo) {
            $q->whereDate('date', '<=', $dateTo);
        }

        return $q->orderBy('created_at', 'desc')->paginate($perPage);
    }

    /**
     * Resolve and validate who should be credited as the sale's salesman.
     * A normal salesman can only sell as themselves; an administrator may
     * attribute a sale to another active company employee.
     */
    private function resolveSalesmanForSale(\App\Models\Company $company, ?int $salesmanId, ?User $actor): ?User
    {
        $targetId = $salesmanId ?? $actor?->id;

        if ($targetId === null) {
            return null;
        }

        $isActiveMember = \Illuminate\Support\Facades\DB::table('company_user')
            ->where('company_id', $company->id)
            ->where('user_id', $targetId)
            ->where('status', 'active')
            ->exists();

        if (! $isActiveMember) {
            throw ValidationException::withMessages([
                'salesman_id' => 'The selected salesman is not an active employee of this company.',
            ]);
        }

        if ($actor !== null && $actor->id !== $targetId) {
            $auth = app(\App\Domains\Authorization\AuthorizationService::class);
            $mayAssign = $auth->companyAllows($actor, $company, 'sales.view_all')
                || $auth->companyAllows($actor, $company, 'employees.manage');

            if (! $mayAssign) {
                throw ValidationException::withMessages([
                    'salesman_id' => 'You are not allowed to attribute a sale to another employee.',
                ]);
            }
        }

        return User::query()->find($targetId);
    }

    public function create(
        CreateSaleData $data,
        bool $bypassStockCheck = false,
        ?string $checkoutKey = null,
        ?int $salesmanId = null,
        ?User $actor = null,
    ): Sale {
        if (empty($data->items)) {
            throw new \InvalidArgumentException('Sale must have at least one item.');
        }

        $company = app(CompanyContext::class)->requireCompany();
        $checkoutFingerprint = $checkoutKey !== null
            ? $this->checkoutFingerprint->fromData($data, $bypassStockCheck)
            : null;

        $actor = $actor ?? auth()->user();
        $salesman = $this->resolveSalesmanForSale($company, $salesmanId, $actor);
        $cashierId = $actor?->id;
        $createdBy = $actor?->username ?? $data->createdBy;

        if ($checkoutKey !== null) {
            $existing = Sale::forCompany($company->id)
                ->withTrashed()
                ->where('checkout_key', $checkoutKey)
                ->first();

            if ($existing) {
                return $this->replayCheckout($existing, $checkoutFingerprint);
            }
        }

        try {
            return DB::transaction(function () use ($data, $bypassStockCheck, $company, $checkoutKey, $checkoutFingerprint, $salesman, $cashierId, $createdBy, $actor) {
                // Resolve customer — 0 means walk-in
                $customer = null;
                if ($data->customerId > 0) {
                    $customer = Contact::lockForUpdate()->findOrFail($data->customerId);
                    if (!in_array('customer', $customer->roles ?? [])) {
                        throw new \InvalidArgumentException('Contact must have the customer role.');
                    }
                }

                $resolvedItems = [];

            foreach ($data->items as $itemData) {
                if ($itemData->packagingQuantity <= 0) {
                    throw new \InvalidArgumentException(
                        "Invalid quantity for product '{$itemData->productName}'."
                    );
                }

                $product = Product::withArchived()->lockForUpdate()->findOrFail($itemData->productId);
                app(\App\Domains\Inventory\Services\CompanyStockService::class)->hydrate($product);

                if ($product->isArchived()) {
                    throw ValidationException::withMessages([
                        'items' => "'{$product->name}' is archived and can't be added to a new sale.",
                    ]);
                }

                $sellingUnit = null;
                $effectiveUnitPrice = 0.0;
                $baseUnitQuantity = 0.0;
                $displayUnitName = null;

                if ($itemData->customUnitId) {
                    if ($itemData->sellingUnitId) {
                        throw ValidationException::withMessages([
                            'items' => 'Choose either a selling unit or a custom measurement unit.',
                        ]);
                    }

                    $defaultUnit = $product->sellingUnits()
                        ->lockForUpdate()
                        ->where('is_default', true)
                        ->first()
                        ?? $product->sellingUnits()->lockForUpdate()->first();

                    if (! $defaultUnit || (float) $defaultUnit->quantity <= 0) {
                        throw ValidationException::withMessages([
                            'items' => "'{$product->name}' does not have a usable default selling unit.",
                        ]);
                    }

                    $option = collect($this->productUnitService->getMeasurementOptions((string) $product->base_unit_id))
                        ->firstWhere('id', $itemData->customUnitId);

                    if (! $option) {
                        throw ValidationException::withMessages([
                            'items' => "Invalid custom measurement unit for '{$product->name}'.",
                        ]);
                    }

                    $baseUnitQuantity = (float) $option['factor'];
                    $effectiveUnitPrice = round(
                        ((float) $defaultUnit->sale_price / (float) $defaultUnit->quantity) * $baseUnitQuantity,
                        4,
                    );
                    $displayUnitName = $itemData->packagingName ?: $option['label'];
                } else {
                    $sellingUnit = $itemData->sellingUnitId
                        ? $product->sellingUnits()->lockForUpdate()->find($itemData->sellingUnitId)
                        : $product->sellingUnits()
                            ->lockForUpdate()
                            ->where('is_default', true)
                            ->first()
                            ?? $product->sellingUnits()->lockForUpdate()->first();

                    if (! $sellingUnit) {
                        throw ValidationException::withMessages([
                            'items' => "'{$product->name}' has no selling unit available.",
                        ]);
                    }

                    if ((float) $sellingUnit->quantity <= 0) {
                        throw ValidationException::withMessages([
                            'items' => "Selling unit for '{$product->name}' has an invalid quantity.",
                        ]);
                    }

                    $baseUnitQuantity = (float) $sellingUnit->quantity;
                    $effectiveUnitPrice = (float) $sellingUnit->sale_price;
                    $displayUnitName = $itemData->packagingName ?: $sellingUnit->name;
                }

                if ($itemData->manualPriceOverride) {
                    $mayOverride = $actor !== null
                        && app(\App\Domains\Authorization\AuthorizationService::class)
                            ->companyAllows($actor, $company, 'products.edit');

                    if (! $mayOverride) {
                        throw ValidationException::withMessages([
                            'items' => "You are not authorized to override the price for '{$product->name}'.",
                        ]);
                    }

                    $effectiveUnitPrice = (float) $itemData->unitPrice;
                } elseif (abs((float) $itemData->unitPrice - $effectiveUnitPrice) > 0.009) {
                    throw ValidationException::withMessages([
                        'items' => "The price for '{$product->name}' changed. Refresh the product and try again.",
                    ]);
                }

                if ($effectiveUnitPrice < 0) {
                    throw ValidationException::withMessages([
                        'items' => "Unit price cannot be negative for '{$product->name}'.",
                    ]);
                }

                $baseQty = $itemData->packagingQuantity * $baseUnitQuantity;
                if ($baseQty <= 0) {
                    throw new \InvalidArgumentException(
                        "Invalid quantity for product '{$itemData->productName}'."
                    );
                }

                // Uncosted opening stock is consumed first and never valued.
                if ((float) $product->uncosted_qty > 0) {
                    $product->uncosted_qty = max(0, (float) $product->uncosted_qty - $baseQty);
                    $product->save();
                }

                $costPrice = app(\App\Domains\Inventory\Services\CostResolver::class)->unitCost($product);
                $displayUnitName = $this->productUnitService->resolveDisplayUnit($displayUnitName);
                $discountPct = max(0, min(100, (float) $itemData->discountPct));
                $gross = round($effectiveUnitPrice * $itemData->packagingQuantity, 2);
                $discountAmount = round($gross * ($discountPct / 100), 2);
                $lineTotal = round($gross - $discountAmount, 2);

                $resolvedItems[] = [
                    'product' => $product,
                    'sellingUnitId' => $sellingUnit?->id,
                    'productName' => $itemData->productName ?: $product->name,
                    'packagingName' => $itemData->packagingName,
                    'displayUnitName' => $displayUnitName,
                    'packagingQuantity' => $itemData->packagingQuantity,
                    'baseUnitQuantity' => $baseUnitQuantity,
                    'baseQuantity' => $baseQty,
                    'unitPrice' => $effectiveUnitPrice,
                    'costPrice' => $costPrice,
                    'discountPct' => $discountPct,
                    'total' => $lineTotal,
                    'category' => $itemData->category ?: ($product->category?->name ?? ''),
                ];
            }

            $subtotal = round(array_sum(array_column($resolvedItems, 'total')), 2);

            // Enforce the employee's discount limit server-side. The browser is
            // never the authority for the cap.
            $discountLimit = $actor !== null
                ? app(\App\Domains\Authorization\AuthorizationService::class)->companyDiscountLimit($actor, $company)
                : null;

            if ($discountLimit !== null) {
                foreach ($resolvedItems as $resolvedItem) {
                    if ((float) $resolvedItem['discountPct'] > $discountLimit + 0.001) {
                        throw ValidationException::withMessages([
                            'items' => "A line discount exceeds your {$discountLimit}% limit.",
                        ]);
                    }
                }

                $overallPct = $subtotal > 0 ? ($data->discount / $subtotal) * 100 : 0;

                if ($overallPct > $discountLimit + 0.001) {
                    throw ValidationException::withMessages([
                        'discount' => "The discount exceeds your {$discountLimit}% limit.",
                    ]);
                }
            }

            if ($data->discount < 0 || $data->discount > $subtotal) {
                throw ValidationException::withMessages([
                    'discount' => 'The sale discount cannot be greater than the subtotal.',
                ]);
            }

            $grandTotal = round(max(0, $subtotal - $data->discount), 2);

            // Tendered money is not revenue: only the applied amount settles the
            // sale. Change is returned and never counted as a payment.
            $tendered = (float) ($data->amountTendered ?? $data->amountPaid);
            if (! is_finite($tendered) || $tendered < 0) {
                throw ValidationException::withMessages([
                    'amount_paid' => 'The payment amount must be zero or greater.',
                ]);
            }

            $amountApplied = round(min($tendered, $grandTotal), 2);
            $changeAmount = round(max(0, $tendered - $grandTotal), 2);
            $outstanding = round(max(0, $grandTotal - $amountApplied), 2);
            $paymentStatus = $outstanding <= 0 ? 'paid' : ($amountApplied > 0 ? 'partial' : 'unpaid');

            $sale = Sale::create([
                'invoice_number' => $data->invoiceNumber,
                'salesman_id' => $salesman?->id,
                'cashier_id' => $cashierId,
                'checkout_key' => $checkoutKey,
                'checkout_fingerprint' => $checkoutFingerprint,
                'source' => $data->source,
                'date' => $data->date,
                'customer_id' => $data->customerId > 0 ? $data->customerId : null,
                'customer_name' => $data->customerName ?: ($customer?->name ?? 'Walk-in Customer'),
                'subtotal' => $subtotal,
                'discount' => $data->discount,
                'grand_total' => $grandTotal,
                'amount_paid' => $amountApplied,
                'amount_tendered' => $tendered,
                'change_amount' => $changeAmount,
                'outstanding_balance' => $outstanding,
                'payment_status' => $paymentStatus,
                'notes' => $data->notes,
                'created_by' => $createdBy,
            ]);

            foreach ($resolvedItems as $item) {
                $product = $item['product'];

                SaleItem::create([
                    'sale_id' => $sale->id,
                    'product_id' => $product->id,
                    'product_name' => $item['productName'],
                    'packaging_name' => $item['displayUnitName'],
                    'packaging_quantity' => $item['packagingQuantity'],
                    'base_unit_quantity' => $item['baseUnitQuantity'],
                    'base_quantity' => $item['baseQuantity'],
                    'unit_price' => $item['unitPrice'],
                    'cost_price' => $item['costPrice'],
                    'total' => $item['total'],
                    'discount_pct' => $item['discountPct'],
                    'category' => $item['category'],
                    'selling_unit_id' => $item['sellingUnitId'],
                ]);

                $this->inventoryService->recordSale(
                    productId: $product->id,
                    quantity: $item['baseQuantity'],
                    packagingName: $item['packagingName'],
                    packagingQuantity: $item['packagingQuantity'],
                    reference: $data->invoiceNumber,
                    notes: "Sale to " . ($customer?->name ?? 'Walk-in Customer'),
                    user: $data->createdBy,
                    referenceId: $sale->id,
                    bypassStockCheck: $bypassStockCheck,
                    unitCost: $item['costPrice'],
                    documentDate: $data->date,
                );
            }

            // Update customer balance: the invoice raises it, the initial
            // payment settles part of it. Both sides must be recorded.
            if ($customer) {
                \App\Domains\Ledger\PartyBalance::apply($customer, $grandTotal);
            }

            $ledger = app(\App\Domains\Ledger\CashLedgerService::class);

            // Initial payment is a real cash receipt — including walk-ins,
            // which have no contact and were previously never recorded.
            if ($amountApplied > 0) {
                $ledger->record([
                    'contact_id' => $customer?->id,
                    'direction' => 'in',
                    'type' => 'collection',
                    'date' => $data->date,
                    'amount' => $amountApplied,
                    'method' => $data->paymentMethod ?: 'cash',
                    'reference' => 'RCPT-' . $data->invoiceNumber,
                    'description' => "Initial payment for {$data->invoiceNumber}",
                    'linked_sale_id' => $sale->id,
                    'source_type' => 'sale',
                    'source_id' => $sale->id,
                    'event_key' => 'sale-initial:' . $sale->id,
                    'created_by' => $createdBy,
                    'collected_by_id' => $cashierId,
                ]);

                if ($customer) {
                    \App\Domains\Ledger\PartyBalance::applyCash($customer, 'collection', $amountApplied);
                }
            }

            // Invoice memo — a credit document, not cash. Kept for backward
            // compatibility; every cash report excludes type='invoice'.
            if ($customer) {
                $ledger->record([
                    'contact_id' => $customer->id,
                    'direction' => 'in',
                    'type' => 'invoice',
                    'date' => $data->date,
                    'amount' => $grandTotal,
                    'method' => $data->paymentMethod,
                    'reference' => $data->invoiceNumber,
                    'description' => "Sale: {$data->invoiceNumber}",
                    'linked_sale_id' => $sale->id,
                    'source_type' => 'sale',
                    'source_id' => $sale->id,
                    'event_key' => 'sale-invoice:' . $sale->id,
                    'created_by' => $data->createdBy,
                ]);
            }

            return $sale->load('items', 'customer');
        });
        } catch (QueryException $e) {
            if ($checkoutKey === null || ! $this->isCheckoutKeyViolation($e)) {
                throw $e;
            }

            $existing = Sale::forCompany($company->id)
                ->withTrashed()
                ->where('checkout_key', $checkoutKey)
                ->first();

            if (! $existing) {
                throw $e;
            }

            return $this->replayCheckout($existing, $checkoutFingerprint);
        }
    }

    private function replayCheckout(Sale $sale, ?string $fingerprint): Sale
    {
        if ($sale->trashed()
            || $fingerprint === null
            || ! hash_equals((string) $sale->checkout_fingerprint, $fingerprint)) {
            throw new CheckoutIdempotencyConflictException(
                'This checkout intent was already used with different cart contents.'
            );
        }

        return $sale->load('items', 'customer');
    }

    private function isCheckoutKeyViolation(QueryException $e): bool
    {
        $message = $e->getMessage();

        return $e->getCode() === '23000'
            && (str_contains($message, 'sales_company_checkout_key_unique')
                || (str_contains($message, 'checkout_key') && str_contains(strtolower($message), 'duplicate')));
    }

    public function get(int $id): Sale
    {
        $sale = Sale::with('items', 'customer')->findOrFail($id);

        $viewer = auth()->user();
        $company = app(CompanyContext::class)->company();

        if ($viewer !== null && $company !== null
            && ! app(\App\Domains\Authorization\AuthorizationService::class)->companyAllows($viewer, $company, 'sales.view_all')) {
            $owns = (int) $sale->salesman_id === $viewer->id || (int) $sale->cashier_id === $viewer->id;

            abort_unless($owns, 404);
        }

        return $sale;
    }

    /**
     * Deprecated — use RecordLifecycleService via SaleController::destroy().
     * This method now delegates to the lifecycle path for consistency.
     */
    public function delete(int $id): ?bool
    {
        $sale = Sale::findOrFail($id);
        app(\App\Services\Lifecycle\RecordLifecycleService::class)->delete(
            $sale,
            request('reason', 'Deleted via service'),
            \Illuminate\Support\Facades\Auth::user() ?? \App\Models\User::first(),
        );
        return true;
    }

    public function restore(int $id): Sale
    {
        $sale = Sale::withTrashed()->findOrFail($id);
        $sale->restore();
        return $sale;
    }
}
