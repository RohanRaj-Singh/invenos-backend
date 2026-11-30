<?php

namespace App\Domains\Sales\Support;

/**
 * Turns a stored contact phone into a WhatsApp-ready destination.
 *
 * Contacts store whatever was typed, so this normalizer is the single place
 * that decides whether a number is usable. It never returns a malformed value:
 * anything it cannot confidently convert becomes null.
 */
final class WhatsAppNumber
{
    public const DEFAULT_COUNTRY_CODE = '92';

    /**
     * Pakistani numbers are stored locally (03xx xxxxxxx), so a bare 0 or a
     * 10-digit mobile must be promoted to the international form.
     */
    public static function normalize(?string $raw, string $defaultCountryCode = self::DEFAULT_COUNTRY_CODE): ?string
    {
        if ($raw === null) {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $raw);

        if ($digits === null || $digits === '') {
            return null;
        }

        // 00 international prefix is the same as a leading +.
        if (str_starts_with($digits, '00')) {
            $digits = substr($digits, 2);
        }

        if ($digits === '' || str_starts_with($digits, '0')) {
            // Local trunk prefix: replace it with the country code.
            $digits = $defaultCountryCode . ltrim($digits, '0');
        } elseif (strlen($digits) === 10 && ! str_starts_with($digits, $defaultCountryCode)) {
            // Bare mobile without a trunk 0 and without a country code.
            $digits = $defaultCountryCode . $digits;
        }

        if (! self::isPlausible($digits)) {
            return null;
        }

        return $digits;
    }

    /**
     * An E.164 number has 11–15 digits and is not a placeholder run of digits.
     */
    private static function isPlausible(string $digits): bool
    {
        $length = strlen($digits);

        if ($length < 11 || $length > 15) {
            return false;
        }

        // Reject placeholders the user typed to fill a required field.
        if (preg_match('/^(\d)\1+$/', $digits) === 1) {
            return false;
        }

        return true;
    }

    /**
     * Build a click-to-chat URL, or null when there is no usable number so the
     * caller can fall back to the WhatsApp chat picker.
     */
    public static function chatUrl(?string $raw, string $message): ?string
    {
        $number = self::normalize($raw);

        if ($number === null) {
            return null;
        }

        return 'https://wa.me/' . $number . '?text=' . rawurlencode($message);
    }
}
