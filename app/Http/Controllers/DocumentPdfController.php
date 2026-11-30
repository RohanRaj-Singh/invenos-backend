<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Settings\Services\CompanySettingService;
use App\Models\PurchaseBill;
use App\Models\Sale;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;

class DocumentPdfController extends Controller
{
    /**
     * DomPDF renders the whole document in one synchronous request, and this app
     * has no queue for document generation. 50 A4 pages is a safe ceiling.
     */
    private const MAX_DOCUMENTS = 50;

    public function invoice(int $id)
    {
        $sale = Sale::with(['items', 'customer'])->findOrFail($id);
        $settings = app(CompanySettingService::class)->get(app(CompanyContext::class)->requireCompany());

        $pdf = Pdf::loadView('documents.invoice', compact('sale', 'settings'))->setPaper('a4');

        return $pdf->download("{$sale->invoice_number}.pdf");
    }

    /** One PDF containing every selected sale invoice, one per page. */
    public function invoices(Request $request)
    {
        $sales = $this->scoped(Sale::with(['items', 'customer']), $request);

        if ($sales->isEmpty()) {
            abort(404, 'No invoices found for the selected records.');
        }

        $settings = app(CompanySettingService::class)->get(app(CompanyContext::class)->requireCompany());

        $pdf = Pdf::loadView('documents.invoices', compact('sales', 'settings'))->setPaper('a4');

        $name = $sales->count() === 1
            ? $sales->first()->invoice_number
            : 'invoices-' . now()->format('Y-m-d');

        return $pdf->download("{$name}.pdf");
    }

    /** One PDF containing every selected purchase bill, one per page. */
    public function purchaseBills(Request $request)
    {
        $purchases = $this->scoped(PurchaseBill::with(['items', 'supplier']), $request);

        if ($purchases->isEmpty()) {
            abort(404, 'No purchase bills found for the selected records.');
        }

        $settings = app(CompanySettingService::class)->get(app(CompanyContext::class)->requireCompany());

        $pdf = Pdf::loadView('documents.purchase-bills', compact('purchases', 'settings'))->setPaper('a4');

        $name = $purchases->count() === 1
            ? $purchases->first()->invoice_ref
            : 'purchase-bills-' . now()->format('Y-m-d');

        return $pdf->download("{$name}.pdf");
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
