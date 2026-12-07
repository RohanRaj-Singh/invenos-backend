<?php

namespace App\Support;

/**
 * Money formatting for printed documents.
 *
 * Mirrors `formatCurrency` in resources/js/lib/format.ts so a printed total
 * agrees with the one on screen. Both round to two decimals only when the
 * figure is fractional: an Rs 799.83 total printed as "Rs 800" hides a
 * calculation problem instead of surfacing one, and an Rs 0.80 per-gram price
 * printed as "Rs 1" makes the price and the line total look like they
 * disagree.
 */
final class Money
{
    public static function format(float|int|string|null $amount): string
    {
        $rounded = round((float) $amount + 1e-9, 2);
        $fractional = abs($rounded - round($rounded)) > 1e-9;

        return number_format($rounded, $fractional ? 2 : 0);
    }

    /** Same, with the currency symbol from the company settings. */
    public static function currency(float|int|string|null $amount, array $settings): string
    {
        $symbol = $settings['business']['currency_symbol'] ?? 'Rs.';

        return $symbol.' '.self::format($amount);
    }
}
