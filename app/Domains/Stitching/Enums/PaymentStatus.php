<?php

namespace App\Domains\Stitching\Enums;

use App\Domains\Stitching\Support\Money;

enum PaymentStatus: string
{
    case Unpaid = 'unpaid';
    case Partial = 'partial';
    case Paid = 'paid';

    public static function derive(string $total, string $paid): self
    {
        $paid = Money::of($paid);

        if (Money::compare($paid, Money::of($total)) >= 0) {
            return self::Paid;
        }

        return Money::isPositive($paid) ? self::Partial : self::Unpaid;
    }

    public function label(): string
    {
        return ucfirst($this->value);
    }

    /** @return array<int, array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(
            fn (self $status) => ['value' => $status->value, 'label' => $status->label()],
            self::cases(),
        );
    }
}
