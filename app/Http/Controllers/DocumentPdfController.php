<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Settings\Services\CompanySettingService;
use App\Models\Sale;
use Barryvdh\DomPDF\Facade\Pdf;

class DocumentPdfController extends Controller
{
    public function invoice(int $id)
    {
        $sale = Sale::with(['items', 'customer'])->findOrFail($id);
        $settings = app(CompanySettingService::class)->get(app(CompanyContext::class)->requireCompany());

        $pdf = Pdf::loadView('documents.invoice', compact('sale', 'settings'))->setPaper('a4');

        return $pdf->download("{$sale->invoice_number}.pdf");
    }
}
