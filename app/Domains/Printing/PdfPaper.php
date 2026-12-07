<?php

namespace App\Domains\Printing;

/**
 * Turns a resolved paper format into dimensions a PDF engine understands.
 *
 * PDF points: 1 mm = 72/25.4 pt. A thermal roll has no page height until the
 * document's content gives it one, which `estimateThermalHeightMm` does from
 * the item count — and the render loop in DocumentPdfController grows it if the
 * estimate was short, so totals are never clipped.
 */
final class PdfPaper
{
    public const MM_TO_PT = 72 / 25.4;

    /** Fixed vertical space a thermal document needs besides its item rows. */
    private const THERMAL_FIXED_MM = 96;

    /** Height of one 9px text line on a receipt, in millimetres. */
    private const THERMAL_LINE_MM = 3.6;

    /** Padding above and below one item block, in millimetres. */
    private const THERMAL_ITEM_PADDING_MM = 1.0;

    /**
     * Average characters of DejaVu Sans 9px that fit per millimetre of width.
     * Measured advance ≈ 1.4 mm/char, so ~0.7 characters fit per mm.
     */
    private const THERMAL_CHARS_PER_MM = 0.7;

    /** Horizontal padding on both sides of the receipt content, in millimetres. */
    private const THERMAL_SIDE_PADDING_MM = 8;

    /**
     * @param  array<string, mixed>  $context  A DocumentRenderService context.
     * @return array{widthPt: float, heightPt: float, orientation: string}
     */
    public static function fromContext(array $context): array
    {
        $paper = $context['paper'];

        $widthPt = (float) $paper['widthMm'] * self::MM_TO_PT;
        $heightPt = $paper['heightMm'] !== null
            ? (float) $paper['heightMm'] * self::MM_TO_PT
            : self::estimateThermalHeightMm(
                count($context['items'] ?? []),
                (float) $paper['widthMm'],
                self::itemNames($context['items'] ?? []),
            ) * self::MM_TO_PT;

        return [
            'widthPt' => $widthPt,
            'heightPt' => $heightPt,
            'orientation' => $heightPt >= $widthPt ? 'portrait' : 'landscape',
        ];
    }

    /**
     * A thermal document's height from its own content and its paper width.
     *
     * A 58 mm column wraps a name that fits on one line at 80 mm, so the
     * estimate must know the width, not just the item count. Each item is the
     * wrapped name lines plus its quantity/price line; everything else on the
     * receipt (identity, meta, rules, totals, footer) is the fixed chrome.
     *
     * The estimate only has to be close: the render loop re-renders with a
     * taller page when the layout spills onto a second page, so a short
     * estimate costs a retry rather than a clipped total.
     *
     * @param  array<int, mixed>  $itemNames  Line names, models or arrays.
     */
    public static function estimateThermalHeightMm(int $itemCount, float $paperWidthMm = 80.0, array $itemNames = []): float
    {
        $contentWidth = max(20.0, $paperWidthMm - self::THERMAL_SIDE_PADDING_MM);
        $charsPerLine = max(8.0, $contentWidth * self::THERMAL_CHARS_PER_MM);

        if ($itemNames !== []) {
            $itemMm = 0.0;

            foreach ($itemNames as $name) {
                $length = mb_strlen(trim(is_string($name) ? $name : ''));
                $nameLines = max(1, (int) ceil($length / $charsPerLine));
                // The name block plus the quantity/price line beneath it.
                $itemMm += ($nameLines + 1) * self::THERMAL_LINE_MM + self::THERMAL_ITEM_PADDING_MM;
            }
        } else {
            // Names unknown: assume one wrapped-possible line each.
            $itemMm = $itemCount * (2 * self::THERMAL_LINE_MM + self::THERMAL_ITEM_PADDING_MM);
        }

        return max(70.0, self::THERMAL_FIXED_MM + $itemMm);
    }

    /**
     * @param  iterable<int, mixed>  $items  Models or arrays with product_name.
     * @return array<int, string>
     */
    private static function itemNames(iterable $items): array
    {
        $names = [];

        foreach ($items as $item) {
            $names[] = is_object($item)
                ? (string) ($item->product_name ?? '')
                : (string) ($item['product_name'] ?? '');
        }

        return $names;
    }
}
