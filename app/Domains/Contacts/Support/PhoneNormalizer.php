<?php

namespace App\Domains\Contacts\Support;

/**
 * Normalise a contact phone number for comparison.
 *
 * The same subscriber reaches the shop as `03001234567`, `300-1234567`,
 * `+92 300 1234567` and `923001234567`. Comparing the raw string would treat
 * those as four different people and let a cashier create four records for
 * one customer.
 *
 * The normalised form is digits only, without the trunk `0` or the country
 * code `92`, so all four collapse to `3001234567`.
 *
 * It is deliberately NOT a database constraint: existing contacts already
 * share a phone number within a company, so a unique index would fail the
 * migration and lock the operator out of their own data. Duplicate prevention
 * therefore happens when a record is created, not by forbidding the second
 * row from existing.
 */
final class PhoneNormalizer
{
    public static function normalize(?string $phone): ?string
    {
        $phone = trim((string) $phone);

        if ($phone === '') {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $phone);

        if ($digits === '' || $digits === null) {
            return null;
        }

        // Drop the international prefix.
        if (strlen($digits) > 10 && str_starts_with($digits, '92')) {
            $digits = substr($digits, 2);
        }

        // Drop the trunk zero.
        if (strlen($digits) === 11 && str_starts_with($digits, '0')) {
            $digits = substr($digits, 1);
        }

        return $digits;
    }
}
