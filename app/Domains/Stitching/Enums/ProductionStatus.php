<?php

namespace App\Domains\Stitching\Enums;

/**
 * Physical progress of a stitching order, deliberately lean for in-shop use.
 *
 * Measurements-confirmed and sent-to-tailor are part of In Progress; receiving
 * the garment back and handing it over are part of Ready. Payment status is a
 * separate concern (see PaymentStatus).
 */
enum ProductionStatus: string
{
    case Received = 'received';
    case InProgress = 'in_progress';
    case ReadyForFitting = 'ready_for_fitting';
    case Ready = 'ready';
    case Delivered = 'delivered';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Received => 'Received',
            self::InProgress => 'In Progress',
            self::ReadyForFitting => 'Ready for Fitting',
            self::Ready => 'Ready',
            self::Delivered => 'Delivered',
            self::Cancelled => 'Cancelled',
        };
    }

    public function isTerminal(): bool
    {
        return $this === self::Delivered || $this === self::Cancelled;
    }

    public function isActiveProduction(): bool
    {
        return ! $this->isTerminal();
    }

    /** @return string[] */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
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
