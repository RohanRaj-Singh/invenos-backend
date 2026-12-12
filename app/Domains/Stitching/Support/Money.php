<?php

namespace App\Domains\Stitching\Support;

use InvalidArgumentException;

/**
 * Exact decimal money for stitching documents.
 *
 * Values are normalised to two decimal places and combined with BCMath, so
 * twenty garment lines and a discount never accumulate binary floating point
 * error. A float is only ever accepted at the boundary (form input, an
 * Eloquent decimal cast) and is rounded once.
 */
final class Money
{
    public const SCALE = 2;

    public static function of(int|float|string $value): string
    {
        if (! is_numeric($value)) {
            throw new InvalidArgumentException("Money must be numeric, got '{$value}'.");
        }

        $number = (float) $value;

        if (! is_finite($number)) {
            throw new InvalidArgumentException('Money must be a finite number.');
        }

        return number_format(round($number, self::SCALE), self::SCALE, '.', '');
    }

    public static function add(string ...$values): string
    {
        $result = '0';

        foreach ($values as $value) {
            $result = bcadd($result, self::of($value), self::SCALE);
        }

        return $result;
    }

    public static function sub(string $minuend, string $subtrahend): string
    {
        return bcsub(self::of($minuend), self::of($subtrahend), self::SCALE);
    }

    public static function mul(string $amount, int|string $factor): string
    {
        if (! is_numeric($factor)) {
            throw new InvalidArgumentException('The multiplier must be numeric.');
        }

        return bcmul(self::of($amount), (string) $factor, self::SCALE);
    }

    public static function compare(string $a, string $b): int
    {
        return bccomp(self::of($a), self::of($b), self::SCALE);
    }

    public static function isNegative(string $value): bool
    {
        return $value !== '' && str_starts_with($value, '-') && bccomp($value, '0', self::SCALE) < 0;
    }

    public static function isPositive(string $value): bool
    {
        return bccomp($value, '0', self::SCALE) > 0;
    }

    public static function isZero(string $value): bool
    {
        return bccomp($value, '0', self::SCALE) === 0;
    }

    public static function max(string $a, string $b): string
    {
        return self::compare($a, $b) >= 0 ? self::of($a) : self::of($b);
    }

    /** @param iterable<int|float|string> $values */
    public static function sum(iterable $values): string
    {
        $result = '0';

        foreach ($values as $value) {
            $result = bcadd($result, self::of($value), self::SCALE);
        }

        return $result;
    }

    public static function toFloat(string $value): float
    {
        return (float) self::of($value);
    }
}
