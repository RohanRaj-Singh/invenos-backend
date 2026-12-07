<?php

namespace App\Domains\Printing;

/**
 * The document layouts a renderer can compose.
 *
 * Each layout has a distinct purpose rather than a distinct name: the classic
 * layout is a full business document on sheet paper, the compact layout is a
 * tighter version of the same content for A5 or a narrow sheet, and the thermal
 * layout is a single-column counter receipt whose width is the paper width.
 */
final class Layouts
{
    public const CLASSIC = 'classic';
    public const COMPACT = 'compact';
    public const THERMAL = 'thermal';

    /**
     * @return array<string, array{id: string, label: string, description: string}>
     */
    public static function all(): array
    {
        return [
            self::CLASSIC => [
                'id' => self::CLASSIC,
                'label' => 'Classic',
                'description' => 'Full business document with header, item table and signatures.',
            ],
            self::COMPACT => [
                'id' => self::COMPACT,
                'label' => 'Compact',
                'description' => 'Tighter spacing for A5 and narrow sheets; no signature block.',
            ],
            self::THERMAL => [
                'id' => self::THERMAL,
                'label' => 'Thermal Receipt',
                'description' => 'Single-column counter receipt on roll paper.',
            ],
        ];
    }

    public static function find(string $id): ?array
    {
        return self::all()[$id] ?? null;
    }
}
