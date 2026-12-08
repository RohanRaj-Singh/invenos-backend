<?php

namespace App\Http\Controllers;

use App\Domains\Authorization\SensitiveData;
use App\Domains\Company\CompanyContext;
use App\Domains\Printing\DocumentRenderService;
use App\Domains\Printing\PdfRenderer;
use App\Domains\Purchasing\DTOs\CreatePurchaseData;
use App\Domains\Purchasing\Exceptions\PurchaseCheckoutConflictException;
use App\Domains\Purchasing\Services\PurchaseService;
use App\Domains\Settings\Services\CompanySettingService;
use App\Http\Requests\Purchases\CreatePurchaseRequest;
use App\Services\Lifecycle\RecordLifecycleService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PurchaseController extends Controller
{
    public function __construct(
        private readonly PurchaseService $purchaseService,
        private readonly RecordLifecycleService $lifecycle,
    ) {}

    public function index(): Response
    {
        $search = request('search', '');
        $supplierId = request('supplier_id') ? (int) request('supplier_id') : null;
        $status = request('status', '');
        $dateFrom = request('date_from', '');
        $dateTo = request('date_to', '');

        $purchases = $this->purchaseService->search(
            query: $search,
            supplierId: $supplierId,
            status: $status,
            dateFrom: $dateFrom,
            dateTo: $dateTo,
            perPage: 25,
        );

        return Inertia::render('purchases/PurchasesList', [
            'purchases' => array_map(
                fn ($purchase) => app(SensitiveData::class)->stripPurchase($purchase->toArray()),
                $purchases->items(),
            ),
            'meta' => [
                'current_page' => $purchases->currentPage(),
                'last_page' => $purchases->lastPage(),
                'per_page' => $purchases->perPage(),
                'total' => $purchases->total(),
            ],
            'filters' => ['search' => $search, 'supplier_id' => $supplierId, 'status' => $status, 'date_from' => $dateFrom, 'date_to' => $dateTo],
            // Bulk printing picks its profile from this list.
            'printProfiles' => app(\App\Domains\Printing\PrintProfileService::class)
                ->listFor(app(CompanyContext::class)->requireCompany(), 'purchase-bill'),
        ]);
    }

    public function create(): Response
    {
        $products = app(\App\Domains\Products\Services\ProductService::class)
            ->search(perPage: 999, activeCompanyOnly: true)
            ->items();
        $suppliers = \App\Models\Contact::whereJsonContains('roles', 'supplier')->orderBy('name')->get(['id', 'name', 'phone', 'email', 'current_balance', 'opening_balance', 'balance_type'])->toArray();
        $sensitive = app(SensitiveData::class);
        $suppliers = array_map(fn ($supplier) => $sensitive->stripContact($supplier), $suppliers);

        return Inertia::render('purchases/PurchaseBill', [
            'products' => $products,
            'suppliers' => $suppliers,
            'companySettings' => app(CompanySettingService::class)->get(app(CompanyContext::class)->requireCompany()),
        ]);
    }

    public function store(CreatePurchaseRequest $request): RedirectResponse
    {
        $data = CreatePurchaseData::fromRequest($request->validated());
        $checkoutKey = trim((string) $request->input('checkout_idempotency_key', '')) ?: null;

        try {
            $purchase = $this->purchaseService->create($data, $checkoutKey);
        } catch (PurchaseCheckoutConflictException $e) {
            return back()->withErrors(['checkout' => $e->getMessage()]);
        }

        return redirect()->route('purchases.show', $purchase->id)
            ->with('success', 'Purchase created successfully.');
    }

    public function show(int $id): Response
    {
        $purchase = $this->purchaseService->get($id);

        $returns = [];
        $deleteBlocker = app(\App\Policies\Lifecycle\PurchasePolicy::class)
            ->deletionBlocker($purchase);

        return Inertia::render('purchases/PurchaseDetail', [
            'purchase' => app(SensitiveData::class)->stripPurchase($purchase->toArray()),
            'returns' => $returns,
            'lifecycle' => [
                'can_delete' => $deleteBlocker === null,
                'delete_blocker' => $deleteBlocker,
            ],
        ]);
    }

    public function printBill(int $id): Response
    {
        $purchase = $this->purchaseService->get($id);
        $company = app(CompanyContext::class)->requireCompany();
        $document = app(DocumentRenderService::class)->resolveForCurrentCompany(
            'purchase-bill',
            request('profile_id') ? (int) request('profile_id') : null,
        );

        return Inertia::render('purchases/PurchasePrint', [
            'purchase' => app(SensitiveData::class)->stripPurchase($purchase->toArray()),
            'document' => $document,
            // With more than one profile the print toolbar offers the choice.
            'profiles' => app(\App\Domains\Printing\PrintProfileService::class)
                ->listFor($company, 'purchase-bill'),
        ]);
    }

    /**
     * The batch print surface for selected purchase bills.
     */
    public function bulkPrint(Request $request): Response
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:50'],
            'ids.*' => ['integer', 'min:1'],
            'profile_id' => ['nullable', 'integer', 'min:1'],
        ]);

        $company = app(CompanyContext::class)->requireCompany();
        $purchases = \App\Models\PurchaseBill::forCompany($company->id)
            ->with(['items.product', 'supplier'])
            ->whereIn('id', $data['ids'])
            ->orderBy('id')
            ->get();

        abort_if($purchases->isEmpty(), 404);

        $profiles = app(\App\Domains\Printing\PrintProfileService::class);
        $document = app(DocumentRenderService::class)->resolveForCurrentCompany(
            'purchase-bill',
            isset($data['profile_id']) ? (int) $data['profile_id'] : null,
        );

        $printDocuments = $purchases
            ->map(fn (\App\Models\PurchaseBill $purchase) => app(SensitiveData::class)->stripPurchase($purchase->toArray()))
            ->values();

        return Inertia::render('purchases/BulkPrint', [
            'documents' => $purchases->map(fn (\App\Models\PurchaseBill $purchase) => [
                'id' => $purchase->id,
                'number' => $purchase->invoice_ref,
                'party' => $purchase->supplier?->name ?? $purchase->supplier_name,
                'date' => $purchase->date,
                'total' => (float) $purchase->total_amount,
                'status' => $purchase->payment_status,
            ])->values(),
            'preview' => $printDocuments->first(),
            'printDocuments' => $printDocuments,
            'document' => $document,
            'profiles' => $profiles->listFor($company, 'purchase-bill'),
            'ids' => $purchases->pluck('id')->values(),
            'total' => (float) $purchases->sum('total_amount'),
            'pdfEndpoint' => '/purchases/bulk/pdf',
            'backUrl' => '/purchases',
        ]);
    }

    /**
     * A single purchase bill as a PDF, so the print page's Share action can
     * hand a real document to the OS share sheet rather than falling back to a
     * message with no attachment. Rendered through the same pipeline as every
     * other document, so the profile's paper size decides the page shape.
     */
    public function pdf(int $id)
    {
        $purchase = $this->purchaseService->get($id);
        $context = app(DocumentRenderService::class)->resolveForCurrentCompany(
            'purchase-bill',
            request('profile_id') ? (int) request('profile_id') : null,
            null,
            true,
        );

        $pdf = app(PdfRenderer::class)->render(
            'documents.purchase-bill',
            ['purchase' => $purchase, 'document' => $context],
            $context,
            true,
        );

        return $pdf->download("{$purchase->invoice_ref}.pdf");
    }

    public function destroy(int $id): RedirectResponse
    {
        $this->authorize('lifecycle.delete-purchases');

        $purchase = \App\Models\PurchaseBill::findOrFail($id);
        $reason = request('reason', 'No reason provided');

        try {
            $this->lifecycle->delete($purchase, $reason, auth()->user());
            return redirect()->route('purchases.index')
                ->with('success', "Purchase {$purchase->invoice_ref} deleted. Inventory reversed.");
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Delete several purchase bills in one request.
     *
     * Purchase deletion is order-sensitive: a bill is blocked when any later
     * inventory movement exists for its products. A selection can therefore
     * legitimately succeed partially, so each bill is attempted separately and
     * the blocked ones are reported rather than aborting the batch.
     */
    public function bulkDestroy(Request $request): RedirectResponse
    {
        $this->authorize('lifecycle.delete-purchases');

        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['integer'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $reason = ($validated['reason'] ?? null) ?: 'Bulk delete';

        $deleted = 0;
        $failures = [];

        $purchases = \App\Models\PurchaseBill::whereIn('id', $validated['ids'])->get();

        foreach ($purchases as $purchase) {
            try {
                $this->lifecycle->delete($purchase, $reason, $request->user());
                $deleted++;
            } catch (\Throwable $e) {
                $failures[] = "{$purchase->invoice_ref}: {$e->getMessage()}";
            }
        }

        if ($failures !== []) {
            $summary = "{$deleted} deleted, " . count($failures) . ' failed — ' . implode(' · ', array_slice($failures, 0, 3));

            return back()->with('error', $summary);
        }

        return back()->with('success', $deleted === 1 ? '1 purchase deleted.' : "{$deleted} purchases deleted.");
    }
}
