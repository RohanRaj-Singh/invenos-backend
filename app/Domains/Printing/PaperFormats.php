<?php

namespace App\Domains\Printing;

/**
 * The paper formats a document can be printed on.
 *
 * Widths and heights are millimetres — the unit a business thinks in and the
 * unit the print profile stores. Renderers convert to CSS or PDF points.
 *
 * Roll formats (thermal paper) have no fixed height: the document grows as
 * long as it needs, so `heightMm` is null and only the width constrains the
 * layout.
 */
final class PaperFormats
{
    /**
     * @return array<string, array{id: string, label: string, kind: string, widthMm: float, heightMm: ?float, aliasOf?: string}>
     */
    public static function all(): array
    {
        return [
            'a4' => ['id' => 'a4', 'label' => 'A4', 'kind' => 'sheet', 'widthMm' => 210, 'heightMm' => 297],
            'a5' => ['id' => 'a5', 'label' => 'A5', 'kind' => 'sheet', 'widthMm' => 148, 'heightMm' => 210],
            'letter' => ['id' => 'letter', 'label' => 'Letter', 'kind' => 'sheet', 'widthMm' => 215.9, 'heightMm' => 279.4],
            'thermal-80' => ['id' => 'thermal-80', 'label' => '80 mm Thermal', 'kind' => 'roll', 'widthMm' => 80, 'heightMm' => null],
            'thermal-58' => ['id' => 'thermal-58', 'label' => '58 mm Thermal', 'kind' => 'roll', 'widthMm' => 58, 'heightMm' => null],
            // Retail names for the same physical rolls. They stay resolvable so
            // existing profiles keep printing, but the selector offers only the
            // canonical millimetre option for each width.
            'thermal-2in' => ['id' => 'thermal-2in', 'label' => '58 mm Thermal (2-inch)', 'kind' => 'roll', 'widthMm' => 58, 'heightMm' => null, 'aliasOf' => 'thermal-58'],
            'thermal-3in' => ['id' => 'thermal-3in', 'label' => '80 mm Thermal (3-inch)', 'kind' => 'roll', 'widthMm' => 80, 'heightMm' => null, 'aliasOf' => 'thermal-80'],
        ];
    }

    public static function find(string $id): ?array
    {
        return self::all()[$id] ?? null;
    }

    /** The canonical format id for a legacy alias, or the id itself. */
    public static function canonicalId(string $id): string
    {
        return self::find($id)['aliasOf'] ?? $id;
    }

    /**
     * Resolve a paper size from a profile.
     *
     * A custom format takes its dimensions from the profile; anything else is
     * looked up in the registry. Unknown ids fall back to A4 rather than
     * producing a document with no page.
     *
     * @return array{id: string, label: string, kind: string, widthMm: float, heightMm: ?float}
     */
    public static function resolveFor(array $profile): array
    {
        $formatId = $profile['paper_format'] ?? 'a4';

        if ($formatId === 'custom') {
            $width = (float) ($profile['custom_width_mm'] ?? 0);
            $height = isset($profile['custom_height_mm']) && $profile['custom_height_mm'] !== null
                ? (float) $profile['custom_height_mm']
                : null;

            // A page with no width cannot be printed; fall back rather than
            // emitting a zero-width document.
            if ($width < PrintProfileService::MIN_CUSTOM_WIDTH_MM || $width > PrintProfileService::MAX_CUSTOM_WIDTH_MM) {
                return self::find('a4');
            }

            return [
                'id' => 'custom',
                'label' => rtrim(rtrim(number_format($width, 1, '.', ''), '0'), '.').' mm',
                'kind' => $height === null ? 'roll' : 'sheet',
                'widthMm' => $width,
                'heightMm' => $height,
            ];
        }

        return self::find($formatId) ?? self::find('a4');
    }
}
