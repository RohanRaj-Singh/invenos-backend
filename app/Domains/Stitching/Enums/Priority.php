<?php

namespace App\Domains\Stitching\Enums;

enum Priority: string
{
    case Standard = 'standard';
    case Urgent = 'urgent';
    case Custom = 'custom';

    public function label(): string
    {
        return match ($this) {
            self::Standard => 'Standard',
            self::Urgent => 'Urgent',
            self::Custom => 'Custom date',
        };
    }

    /** @return string[] */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
