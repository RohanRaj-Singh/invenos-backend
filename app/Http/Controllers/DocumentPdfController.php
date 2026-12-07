<?php

namespace App\Http\Controllers;

use App\Domains\Printing\DocumentRenderService;
use App\Domains\Printing\Layouts;
use App\Domains\Printing\PdfRenderer;
use App\Models\PurchaseBill;
use App\Models\Sale;
use Illuminate\Http\Request;

/**
 * Document PDFs.
 *
 * The paper size comes from the resolved print profile, not from a constant:
 * an A4 profile and an 80 mm profile produce differently shaped documents from
 * the same transaction. PdfRenderer owns the page sizing and the thermal
 * grow-to-fit loop; this controller only owns authorization and the data.
 */
class DocumentPdfController extends Controller
{
    /**
     * DomPDF renders the whole document in one synchronous request, and this app
     * has no queue for document generation. 50 A4 pages is a safe ceiling.
     */
    private const MAX_DOCUMENTS = 50;

    public function __construct(
        private readonly DocumentRenderService $renderer,
        private readonly PdfRenderer $pdf,
    ) {}

    public function invoice(int $id, Request $request)
    {
        // Item snapshots (name, packaging, unit price, total) are columns on the
        // line tables, so eager loading only needs the transaction's own relations.
        $sale = Sale::with(['items.product', 'customer'])->findOrFail($id);
        $context = $this->renderer->resolveForCurrentCompany('sale-invoice', $this->profileId($request), null, true);
        // The item count drives the thermal height estimate in PdfPaper.
        $context['items'] = $sale->items;

        $view = $this->isThermal($context) ? 'documents.thermal-receipt-wrapper' : 'documents.invoice';

        $pdf = $this->pdf->render(
            $view,
            ['sale' => $sale, 'document' => $context],
            $context,
            true,
        );

        return $pdf->download("{$sale->invoice_number}.pdf");
    }

    /**
     * The same sale as a counter receipt.
     *
     * A receipt is a thermal profile of the sale document, so the profile
     * decides the paper and the template follows the resolved context.
     */
    public function receipt(int $id, Request $request)
    {
        $sale = Sale::with(['items.product', 'customer'])->findOrFail($id);
        $context = $this->renderer->resolveReceiptForCurrentCompany('sale-invoice', $this->profileId($request));
        // The item count drives the thermal height estimate in PdfPaper.
        $context['items'] = $sale->items;

        $view = $this->isThermal($context) ? 'documents.thermal-receipt-wrapper' : 'documents.invoice';

        $pdf = $this->pdf->render(
            $view,
            ['sale' => $sale, 'document' => $context],
            $context,
            true,
        );

        return $pdf->download("{$sale->invoice_number}-receipt.pdf");
    }

    /**
     * A sales or purchase return as a document.
     *
     * The return's own `type` picks the document type — and therefore its
     * profiles — so a customer credit note and a supplier debit note can carry
     * different paper and different visibility settings.
     */
    public function returnDocument(int $id, Request $request)
    {
        $return = \App\Models\ReturnModel::with(['items.product', 'contact', 'reason'])->findOrFail($id);
        $documentType = strtoupper($return->type) === 'PURCHASE' ? 'purchase-return' : 'sale-return';

        $context = $this->renderer->resolveForCurrentCompany($documentType, $this->profileId($request), null, true);
        $context['items'] = $return->items;

        $pdf = $this->pdf->render(
            'documents.return-document',
            ['return' => $return, 'document' => $context],
            $context,
            true,
        );

        return $pdf->download("{$return->return_number}.pdf");
    }

    /**
     * A payment receipt, on the profile's paper.
     *
     * A thermal profile produces a counter slip; an A4 profile produces a
     * formal acknowledgement the customer can file. Same payment, same snapshot.
     */
    public function paymentReceipt(int $id, Request $request)
    {
        $payment = \App\Models\FinancialTransaction::with(['contact', 'sale', 'purchase', 'collectedBy'])->findOrFail($id);
        $context = $this->renderer->resolveForCurrentCompany('payment-receipt', $this->profileId($request), null, true);
        $context['items'] = [];

        $isRoll = $context['paper']['kind'] === 'roll';
        $view = $isRoll ? 'documents.thermal-payment-wrapper' : 'documents.payment-receipt';

        $pdf = $this->pdf->render($view, ['payment' => $payment, 'document' => $context], $context, true);

        return $pdf->download("{$payment->reference}.pdf");
    }

    /** A thermal context uses the receipt template whatever route produced it. */
    private function isThermal(array $context): bool
    {
        return ($context['paper']['kind'] ?? null) === 'roll'
            || ($context['layout'] ?? null) === Layouts::THERMAL;
    }

    /** One PDF containing every selected sale invoice, one per page. */
    public function invoices(Request $request)
    {
        $sales = $this->scoped(Sale::with(['items.product', 'customer']), $request);

        if ($sales->isEmpty()) {
            abort(404, 'No invoices found for the selected records.');
        }

        $context = $this->renderer->resolveForCurrentCompany('sale-invoice', $this->profileId($request), null, true);
        $context['items'] = $sales->first()->items;

        $pdf = $this->pdf->render(
            'documents.invoices',
            ['sales' => $sales, 'document' => $context],
            $context,
        );

        $name = $sales->count() === 1
            ? $sales->first()->invoice_number
            : 'invoices-' . now()->format('Y-m-d');

        return $pdf->download("{$name}.pdf");
    }

    /** One PDF containing every selected purchase bill, one per page. */
    public function purchaseBills(Request $request)
    {
        $purchases = $this->scoped(PurchaseBill::with(['items.product', 'supplier']), $request);

        if ($purchases->isEmpty()) {
            abort(404, 'No purchase bills found for the selected records.');
        }

        $context = $this->renderer->resolveForCurrentCompany('purchase-bill', $this->profileId($request), null, true);
        $context['items'] = $purchases->first()->items;

        $pdf = $this->pdf->render(
            'documents.purchase-bills',
            ['purchases' => $purchases, 'document' => $context],
            $context,
        );

        $name = $purchases->count() === 1
            ? $purchases->first()->invoice_ref
            : 'purchase-bills-' . now()->format('Y-m-d');

        return $pdf->download("{$name}.pdf");
    }

    private function profileId(Request $request): ?int
    {
        $validated = $request->validate([
            'profile_id' => ['nullable', 'integer', 'min:1'],
        ]);

        return isset($validated['profile_id']) ? (int) $validated['profile_id'] : null;
    }

    /**
     * Resolve the requested ids through the company-scoped query so a crafted id
     * from another company yields nothing instead of leaking a document.
     */
    private function scoped($query, Request $request)
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:' . self::MAX_DOCUMENTS],
            'ids.*' => ['integer'],
        ]);

        $ids = collect($validated['ids'])
            ->map(fn ($id) => (int) $id)
            ->filter(fn (int $id) => $id > 0)
            ->unique()
            ->values();

        return $query->whereIn('id', $ids)->orderBy('id')->get();
    }
}
