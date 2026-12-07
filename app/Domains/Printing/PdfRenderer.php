<?php

namespace App\Domains\Printing;

use Barryvdh\DomPDF\Facade\Pdf;
use Barryvdh\DomPDF\PDF as DomPdf;

/**
 * Renders resolved document contexts as PDFs.
 *
 * One implementation of "paper size from the profile, thermal pages grow to fit
 * their content" — used by every controller that produces a document PDF, so an
 * 80 mm receipt is never an A4 page with a receipt drawn in one corner.
 */
class PdfRenderer
{
    /** Thermal pages grow by this factor each time the estimate proves short. */
    private const THERMAL_GROWTH = 1.4;

    private const THERMAL_MAX_RETRIES = 4;

    /**
     * Render a document view at its profile's paper size.
     *
     * @param  array<string, mixed>  $data  View data, including `document`.
     * @param  array<string, mixed>  $context  A DocumentRenderService context.
     * @param  bool  $singleDocument  Whether one document owns this PDF. A bulk
     *   render legitimately spans pages; only a single thermal document has to
     *   fit on one.
     */
    public function render(string $view, array $data, array $context, bool $singleDocument = false): DomPdf
    {
        $paper = PdfPaper::fromContext($context);
        $isRoll = ($paper['heightMm'] ?? null) === null;

        $heightPt = $paper['heightPt'];
        $pdf = null;

        for ($attempt = 0; $attempt <= self::THERMAL_MAX_RETRIES; $attempt++) {
            $pdf = Pdf::loadView($view, $data)->setPaper(
                [0, 0, $paper['widthPt'], $heightPt],
                $paper['orientation'],
            );

            if (! $isRoll || ! $singleDocument || $attempt === self::THERMAL_MAX_RETRIES) {
                return $pdf;
            }

            if ($this->pageCount($pdf) <= 1) {
                return $pdf;
            }

            // The estimate was short: a taller page costs a retry, while
            // clipping the grand total would cost a wrong receipt.
            $heightPt *= self::THERMAL_GROWTH;
        }

        return $pdf;
    }

    /** Page count of a rendered document, read from the underlying engine. */
    private function pageCount(DomPdf $pdf): int
    {
        // loadView only builds the document; the canvas has no laid-out pages
        // until the engine runs. output() renders once and caches the result,
        // so the download that follows does not render a second time.
        $pdf->output();

        $canvas = $pdf->getDomPDF()->getCanvas();

        return method_exists($canvas, 'get_page_count') ? $canvas->get_page_count() : 1;
    }
}
