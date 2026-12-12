<?php

namespace App\Http\Controllers\Stitching;

use App\Domains\Company\CompanyContext;
use App\Domains\Printing\DocumentRenderService;
use App\Domains\Printing\Layouts;
use App\Domains\Printing\PdfRenderer;
use App\Domains\Printing\PrintProfileService;
use App\Http\Controllers\Controller;
use App\Models\StitchingOrder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Stitching receipts on the shared printing pipeline.
 *
 * The document type, profile, paper and layout all come from the existing
 * Printing domain; this controller only supplies the order and picks the
 * sheet or thermal Blade template from the resolved context.
 */
class StitchingPrintController extends Controller
{
    public function __construct(
        private readonly CompanyContext $context,
        private readonly DocumentRenderService $renderer,
        private readonly PdfRenderer $pdf,
        private readonly PrintProfileService $profiles,
    ) {}

    public function print(Request $request, int $order): Response
    {
        $record = StitchingOrder::query()->with(['items', 'contact'])->findOrFail($order);
        $document = $this->renderer->resolveForCurrentCompany('stitching-receipt', $this->profileId($request));

        return Inertia::render('stitching/Print/OrderReceipt', [
            'order' => $record,
            'document' => $document,
            'profiles' => $this->profiles->listFor($this->context->requireCompany(), 'stitching-receipt'),
        ]);
    }

    public function pdf(Request $request, int $order)
    {
        $record = StitchingOrder::query()->with(['items', 'contact'])->findOrFail($order);
        $context = $this->renderer->resolveForCurrentCompany('stitching-receipt', $this->profileId($request), null, true);
        $context['items'] = $record->items;

        $thermal = ($context['paper']['kind'] ?? null) === 'roll'
            || ($context['layout'] ?? null) === Layouts::THERMAL;

        $pdf = $this->pdf->render(
            $thermal ? 'documents.thermal-stitching-receipt' : 'documents.stitching-receipt',
            ['order' => $record, 'document' => $context],
            $context,
            true,
        );

        return $pdf->download("{$record->order_number}.pdf");
    }

    private function profileId(Request $request): ?int
    {
        $validated = $request->validate([
            'profile_id' => ['nullable', 'integer', 'min:1'],
        ]);

        return isset($validated['profile_id']) ? (int) $validated['profile_id'] : null;
    }
}
