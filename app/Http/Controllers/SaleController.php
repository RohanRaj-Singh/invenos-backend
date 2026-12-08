<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Authorization\SensitiveData;
use App\Domains\Printing\DocumentRenderService;
use App\Domains\Products\Services\ProductService;
use App\Domains\Sales\DTOs\CreateSaleData;
use App\Domains\Sales\Exceptions\CheckoutIdempotencyConflictException;
use App\Domains\Sales\Services\SaleService;
use App\Domains\Sales\Support\WhatsAppNumber;
use App\Domains\Settings\Services\CompanySettingService;
use App\Http\Requests\Sales\CreateSaleRequest;
use App\Services\Lifecycle\RecordLifecycleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SaleController extends Controller
{
    public function __construct(
        private readonly SaleService $saleService,
        private readonly RecordLifecycleService $lifecycle,
    ) {}

    public function index(): Response
    {
        $search = request('search', '');
        $customerId = request('customer_id') ? (int) request('customer_id') : null;
        $paymentStatus = request('payment_status', '');
        $dateFrom = request('date_from', '');
        $dateTo = request('date_to', '');

        $perPage = (int) request('per_page', 25);
        $perPage = $perPage >= 1 ? min($perPage, 1000) : 25;

        $sales = $this->saleService->search(
            query: $search,
            customerId: $customerId,
            paymentStatus: $paymentStatus,
            dateFrom: $dateFrom,
            dateTo: $dateTo,
            perPage: $perPage,
        );

        return Inertia::render('sales/SalesList', [
            'sales' => array_map(
                fn ($sale) => app(SensitiveData::class)->stripSale($sale->toArray()),
                $sales->items(),
            ),
            'meta' => [
                'current_page' => $sales->currentPage(),
                'last_page' => $sales->lastPage(),
                'per_page' => $sales->perPage(),
                'total' => $sales->total(),
            ],
            'filters' => ['search' => $search, 'customer_id' => $customerId, 'payment_status' => $paymentStatus, 'date_from' => $dateFrom, 'date_to' => $dateTo, 'per_page' => $perPage],
            // Bulk printing picks its profile from this list.
            'printProfiles' => app(\App\Domains\Printing\PrintProfileService::class)
                ->listFor(app(CompanyContext::class)->requireCompany(), 'sale-invoice'),
        ]);
    }

    public function create(): Response
    {
        return $this->posResponse();
    }

    /**
     * Lightweight POS product lookup. The catalogue is searched on the server
     * so the till does not have to hold (or cap at 999) every product.
     */
    public function posProducts(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:20'],
        ]);

        $query = trim((string) ($data['q'] ?? ''));

        if ($query === '') {
            return response()->json(['products' => []]);
        }

        $products = app(ProductService::class)->searchForPos($query, (int) ($data['limit'] ?? 8));

        return response()->json([
            'products' => $products->map(fn (\App\Models\Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'sku' => $product->sku,
                'barcode' => $product->barcode,
                'base_unit_id' => $product->base_unit_id,
                'track_inventory' => (bool) $product->track_inventory,
                'low_stock_threshold' => (float) $product->low_stock_threshold,
                'stock_quantity' => (float) ($product->stock_quantity ?? 0),
                'status' => $product->status,
                'category' => $product->category?->name ?? '',
                'selling_units' => $product->sellingUnits->map(fn ($unit) => [
                    'id' => $unit->id,
                    'name' => $unit->name,
                    'unit_id' => $unit->unit_id,
                    'quantity' => (float) $unit->quantity,
                    'sale_price' => (float) $unit->sale_price,
                    'is_default' => (bool) $unit->is_default,
                ])->values(),
            ])->values(),
        ]);
    }

    public function store(CreateSaleRequest $request): RedirectResponse|Response|\Illuminate\Http\JsonResponse
    {
        $data = CreateSaleData::fromRequest($request->validated());
        $bypassStock = $request->boolean('bypass_stock_check', false);
        $checkoutKey = trim((string) $request->input('checkout_idempotency_key', '')) ?: null;

        try {
            $sale = $this->saleService->create(
                $data,
                $bypassStock,
                $checkoutKey,
                $request->filled('salesman_id') ? (int) $request->input('salesman_id') : null,
                $request->user(),
            );
        } catch (CheckoutIdempotencyConflictException $e) {
            if ($request->header('X-Inertia')) {
                return back()->withErrors(['checkout' => $e->getMessage()]);
            }

            return response()->json(['message' => $e->getMessage()], 409);
        }

        // The POS receipt must display the persisted sale, not client-generated
        // identifiers. Re-render the POS with the authoritative sale so Inertia
        // keeps its CSRF handling and the cashier stays on the checkout screen.
        if ($request->boolean('with_sale')) {
            return $this->posResponse(receiptSale: $this->receiptPayload($sale));
        }

        return redirect()->route('sales.show', $sale->id)
            ->with('success', 'Sale created successfully.');
    }

    public function receipt(int $id): \Illuminate\Http\JsonResponse
    {
        return response()->json([
            'sale' => $this->receiptPayload($this->saleService->get($id)),
        ]);
    }

    private function posResponse(?array $receiptSale = null): Response
    {
        $company = app(CompanyContext::class)->requireCompany();

        return Inertia::render('pos/SaleBill', [
            'customers' => \App\Models\Contact::whereJsonContains('roles', 'customer')->orderBy('name')->get(['id', 'name', 'phone'])->toArray(),
            'companySettings' => app(CompanySettingService::class)->get($company),
            'receiptSale' => $receiptSale,
        ]);
    }

    private function receiptPayload(\App\Models\Sale $sale): array
    {
        $sale->loadMissing('items', 'customer');
        $payment = $sale->financialTransactions()
            ->where('type', 'collection')
            ->whereNull('reversed_at')
            ->latest('id')
            ->first();

        return [
            'id' => $sale->id,
            'invoice_number' => $sale->invoice_number,
            'date' => $sale->date?->format('Y-m-d'),
            'created_at' => $sale->created_at?->toIso8601String(),
            'payment_status' => $sale->payment_status,
            'payment_method' => $payment?->method,
            'customer' => [
                'id' => $sale->customer_id,
                'name' => $sale->customer_name,
                'phone' => $sale->customer?->phone,
                'whatsapp' => WhatsAppNumber::normalize($sale->customer?->phone),
            ],
            'subtotal' => (float) $sale->subtotal,
            'discount' => (float) $sale->discount,
            'grand_total' => (float) $sale->grand_total,
            'amount_paid' => (float) $sale->amount_paid,
            'amount_tendered' => (float) ($sale->amount_tendered ?? $sale->amount_paid),
            'change_amount' => (float) $sale->change_amount,
            'advance_amount' => (float) ($sale->advance_amount ?? 0),
            'outstanding_balance' => (float) $sale->outstanding_balance,
            'items' => $sale->items->map(fn ($item) => [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'product_name' => $item->product_name,
                'selling_unit_id' => $item->selling_unit_id,
                'unit_name' => $item->packaging_name,
                'quantity' => (float) $item->packaging_quantity,
                'unit_price' => (float) $item->unit_price,
                'discount_pct' => (float) $item->discount_pct,
                'total' => (float) $item->total,
                'category' => $item->category,
            ])->values()->all(),
        ];
    }

    public function show(int $id): Response
    {
        $sale = $this->saleService->get($id);
        return Inertia::render('sales/SaleDetail', [
            'sale' => $this->withWhatsAppNumber(app(SensitiveData::class)->stripSale($sale->toArray())),
        ]);
    }

    public function printInvoice(int $id): Response
    {
        $sale = $this->saleService->get($id);
        $company = app(CompanyContext::class)->requireCompany();
        $profiles = app(\App\Domains\Printing\PrintProfileService::class);
        $document = app(DocumentRenderService::class)->resolveForCurrentCompany(
            'sale-invoice',
            request('profile_id') ? (int) request('profile_id') : null,
        );

        return Inertia::render('sales/SalePrint', [
            'sale' => $this->withWhatsAppNumber(app(SensitiveData::class)->stripSale($sale->toArray())),
            'document' => $document,
            // With more than one profile the print toolbar offers the choice.
            'profiles' => $profiles->listFor($company, 'sale-invoice'),
        ]);
    }

    /**
     * The receipt's print surface.
     *
     * A receipt is a thermal profile of the same sale document, not a separate
     * document type. The POS dialog navigates here instead of opening a PDF
     * endpoint, so printing ends in the browser's print dialog with the profile
     * selector and share actions available — never in a silent file download.
     */
    public function printReceipt(int $id): Response
    {
        $sale = $this->saleService->get($id);
        $company = app(CompanyContext::class)->requireCompany();
        $profiles = app(\App\Domains\Printing\PrintProfileService::class);
        $document = app(DocumentRenderService::class)->resolveReceiptForCurrentCompany(
            'sale-invoice',
            request('profile_id') ? (int) request('profile_id') : null,
        );

        return Inertia::render('sales/ReceiptPrint', [
            'sale' => $this->withWhatsAppNumber(app(SensitiveData::class)->stripSale($sale->toArray())),
            'document' => $document,
            'profiles' => $profiles->listForReceipt($company, 'sale-invoice'),
        ]);
    }

    /**
     * The batch print surface: one profile choice and a preview for a selected
     * set of sales, with the bulk PDF behind the workspace actions.
     */
    public function bulkPrint(Request $request): Response
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:50'],
            'ids.*' => ['integer', 'min:1'],
            'profile_id' => ['nullable', 'integer', 'min:1'],
        ]);

        $company = app(CompanyContext::class)->requireCompany();
        $sales = \App\Models\Sale::forCompany($company->id)
            ->with(['items.product', 'customer'])
            ->whereIn('id', $data['ids'])
            ->orderBy('id')
            ->get();

        abort_if($sales->isEmpty(), 404);

        $profiles = app(\App\Domains\Printing\PrintProfileService::class);
        $document = app(DocumentRenderService::class)->resolveForCurrentCompany(
            'sale-invoice',
            isset($data['profile_id']) ? (int) $data['profile_id'] : null,
        );

        $printDocuments = $sales
            ->map(fn (\App\Models\Sale $sale) => $this->withWhatsAppNumber(
                app(SensitiveData::class)->stripSale($sale->toArray()),
            ))
            ->values();

        return Inertia::render('sales/BulkPrint', [
            'documents' => $sales->map(fn (\App\Models\Sale $sale) => [
                'id' => $sale->id,
                'number' => $sale->invoice_number,
                'party' => $sale->customer?->name ?? $sale->customer_name,
                'date' => $sale->date,
                'total' => (float) $sale->grand_total,
                'status' => $sale->payment_status,
            ])->values(),
            'preview' => $printDocuments->first(),
            'printDocuments' => $printDocuments,
            'document' => $document,
            'profiles' => $profiles->listFor($company, 'sale-invoice'),
            'ids' => $sales->pluck('id')->values(),
            'total' => (float) $sales->sum('grand_total'),
            'pdfEndpoint' => '/sales/bulk/pdf',
            'backUrl' => '/sales',
        ]);
    }

    /**
     * Attach the normalized destination next to the customer's stored phone so
     * the frontend never has to re-implement phone parsing.
     */
    private function withWhatsAppNumber(array $sale): array
    {
        if (isset($sale['customer']) && is_array($sale['customer'])) {
            $sale['customer']['whatsapp'] = WhatsAppNumber::normalize($sale['customer']['phone'] ?? null);
        }

        return $sale;
    }

    public function destroy(int $id): RedirectResponse
    {
        $this->authorize('lifecycle.delete-sales');

        $sale = \App\Models\Sale::findOrFail($id);
        $reason = request('reason', 'No reason provided');

        try {
            $this->lifecycle->delete($sale, $reason, auth()->user());
            return redirect()->route('sales.index')
                ->with('success', "Sale {$sale->invoice_number} deleted. Inventory reversed.");
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Delete several sales in one request.
     *
     * Each sale is deleted independently: one refusal must not roll back the
     * rest. A sale is refused when a return already references it, so partial
     * success is the expected outcome here, not an error.
     */
    public function bulkDestroy(Request $request): RedirectResponse
    {
        $this->authorize('lifecycle.delete-sales');

        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['integer'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $reason = ($validated['reason'] ?? null) ?: 'Bulk delete';

        $deleted = 0;
        $failures = [];

        // Company scope makes an out-of-scope id resolve to nothing.
        $sales = \App\Models\Sale::whereIn('id', $validated['ids'])->get();

        foreach ($sales as $sale) {
            try {
                $this->lifecycle->delete($sale, $reason, $request->user());
                $deleted++;
            } catch (\Throwable $e) {
                $failures[] = "{$sale->invoice_number}: {$e->getMessage()}";
            }
        }

        if ($failures !== []) {
            $summary = "{$deleted} deleted, " . count($failures) . ' failed — ' . implode(' · ', array_slice($failures, 0, 3));

            return back()->with('error', $summary);
        }

        return back()->with('success', $deleted === 1 ? '1 sale deleted.' : "{$deleted} sales deleted.");
    }
}
