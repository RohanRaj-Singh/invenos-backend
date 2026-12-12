<?php

namespace App\Domains\Stitching;

/**
 * The Pakistani garment starter catalog.
 *
 * This is data, not workflow: the installer copies a template into a company's
 * own garment types and measurement fields, after which everything is fully
 * editable. Adding a garment later is a new entry here plus its field codes.
 *
 * Measurement fields are resolved from one shared dictionary so a semantic
 * code (chest, choli_bust, lehenga_length) always carries the same label and
 * help text. Garment-specific concepts keep their own codes; they are never
 * folded into a generic one.
 */
final class GarmentCatalog
{
    public const DEFAULT_UNIT = 'in';

    /** @var array<string, string> */
    public const CATEGORIES = [
        'men' => "Men's",
        'women' => "Women's",
        'children' => "Children's",
    ];

    /**
     * Shared measurement dictionary: code => label, optional help text.
     *
     * Codes are stable identities. Labels may differ in future locales, but a
     * code must never change meaning.
     *
     * @var array<string, array{label: string, help?: string}>
     */
    private const MEASUREMENTS = [
        'chest' => ['label' => 'Chest', 'help' => 'Around the fullest part of the chest, tape level.'],
        'bust' => ['label' => 'Bust', 'help' => 'Around the fullest part of the bust.'],
        'waist' => ['label' => 'Waist', 'help' => 'Around the natural waistline.'],
        'hip' => ['label' => 'Hip', 'help' => 'Around the fullest part of the hips.'],
        'shoulder' => ['label' => 'Shoulder', 'help' => 'Seam to seam across the back of the shoulders.'],
        'neck' => ['label' => 'Neck', 'help' => 'Around the base of the neck.'],
        'armhole' => ['label' => 'Armhole', 'help' => 'Around the arm at the shoulder joint.'],
        'sleeve_length' => ['label' => 'Sleeve Length', 'help' => 'Shoulder seam to wrist or desired cuff.'],
        'cuff' => ['label' => 'Cuff'],
        'kameez_length' => ['label' => 'Kameez Length'],
        'kurta_length' => ['label' => 'Kurta Length'],
        'shirt_length' => ['label' => 'Shirt Length'],
        'coat_length' => ['label' => 'Coat Length'],
        'length' => ['label' => 'Length'],
        'thigh' => ['label' => 'Thigh'],
        'knee' => ['label' => 'Knee'],
        'bottom' => ['label' => 'Bottom'],
        'shalwar_length' => ['label' => 'Shalwar Length'],
        'inseam' => ['label' => 'Inseam', 'help' => 'Crotch to ankle on the inside of the leg.'],
        'outseam' => ['label' => 'Outseam'],
        'blouse_bust' => ['label' => 'Blouse Bust'],
        'blouse_waist' => ['label' => 'Blouse Waist'],
        'blouse_length' => ['label' => 'Blouse Length'],
        'blouse_shoulder' => ['label' => 'Blouse Shoulder'],
        'blouse_sleeve_length' => ['label' => 'Blouse Sleeve Length'],
        'blouse_armhole' => ['label' => 'Blouse Armhole'],
        'saree_length' => ['label' => 'Saree Length'],
        'petticoat_waist' => ['label' => 'Petticoat Waist'],
        'lehenga_waist' => ['label' => 'Lehenga Waist'],
        'lehenga_hip' => ['label' => 'Lehenga Hip'],
        'lehenga_length' => ['label' => 'Lehenga Length'],
        'choli_bust' => ['label' => 'Choli Bust'],
        'choli_waist' => ['label' => 'Choli Waist'],
        'choli_length' => ['label' => 'Choli Length'],
        'choli_shoulder' => ['label' => 'Choli Shoulder'],
        'choli_sleeve_length' => ['label' => 'Choli Sleeve Length'],
        'kurti_length' => ['label' => 'Kurti Length'],
        'frock_length' => ['label' => 'Frock Length'],
        'hood_length' => ['label' => 'Hood Length'],
    ];

    /**
     * Template definitions in display order. Fields are stable measurement
     * codes, in the order a tailor usually measures them.
     *
     * @var array<string, array{name: string, category: string, description: string, fields: string[]}>
     */
    private const TEMPLATES = [
        'shalwar_kameez' => [
            'name' => 'Shalwar Kameez',
            'category' => 'men',
            'description' => 'Traditional two-piece suit: long shirt with a loose shalwar.',
            'fields' => ['chest', 'waist', 'hip', 'shoulder', 'kameez_length', 'sleeve_length', 'neck', 'armhole', 'shalwar_length', 'thigh', 'knee', 'bottom'],
        ],
        'kurta' => [
            'name' => 'Kurta',
            'category' => 'men',
            'description' => 'Long tunic worn on its own or over a shalwar.',
            'fields' => ['chest', 'waist', 'shoulder', 'kurta_length', 'sleeve_length', 'neck', 'armhole'],
        ],
        'waistcoat' => [
            'name' => 'Waistcoat',
            'category' => 'men',
            'description' => 'Fitted sleeveless vest worn over a kameez or shirt.',
            'fields' => ['chest', 'waist', 'shoulder', 'length', 'neck'],
        ],
        'sherwani' => [
            'name' => 'Sherwani',
            'category' => 'men',
            'description' => 'Formal long coat for weddings and events.',
            'fields' => ['chest', 'waist', 'hip', 'shoulder', 'length', 'sleeve_length', 'neck', 'armhole'],
        ],
        'mens_shirt' => [
            'name' => "Men's Shirt",
            'category' => 'men',
            'description' => 'Everyday collared shirt.',
            'fields' => ['chest', 'waist', 'shoulder', 'shirt_length', 'sleeve_length', 'neck', 'cuff'],
        ],
        'mens_trouser' => [
            'name' => "Men's Trouser",
            'category' => 'men',
            'description' => 'Straight or tapered trouser.',
            'fields' => ['waist', 'hip', 'inseam', 'outseam', 'thigh', 'knee', 'bottom'],
        ],
        'shalwar' => [
            'name' => 'Shalwar',
            'category' => 'men',
            'description' => 'Loose pleated trouser on its own.',
            'fields' => ['waist', 'hip', 'length', 'thigh', 'knee', 'bottom'],
        ],
        'pajama' => [
            'name' => 'Pajama',
            'category' => 'men',
            'description' => 'Straight-cut trouser with a drawstring waist.',
            'fields' => ['waist', 'hip', 'length', 'inseam', 'thigh', 'bottom'],
        ],
        'prince_coat' => [
            'name' => 'Prince Coat',
            'category' => 'men',
            'description' => 'Short formal coat, usually thigh length.',
            'fields' => ['chest', 'waist', 'shoulder', 'coat_length', 'sleeve_length', 'neck', 'armhole'],
        ],
        'ladies_shalwar_kameez' => [
            'name' => 'Ladies Shalwar Kameez',
            'category' => 'women',
            'description' => "Women's kameez with a matching shalwar.",
            'fields' => ['bust', 'waist', 'hip', 'shoulder', 'kameez_length', 'sleeve_length', 'neck', 'armhole', 'shalwar_length', 'thigh', 'bottom'],
        ],
        'saree_with_blouse' => [
            'name' => 'Saree with Blouse',
            'category' => 'women',
            'description' => 'Saree with a fitted blouse and petticoat waist.',
            'fields' => ['blouse_bust', 'blouse_waist', 'blouse_length', 'blouse_shoulder', 'blouse_sleeve_length', 'blouse_armhole', 'saree_length', 'petticoat_waist'],
        ],
        'lehenga_with_choli' => [
            'name' => 'Lehenga with Choli',
            'category' => 'women',
            'description' => 'Flared lehenga skirt with a choli top.',
            'fields' => ['lehenga_waist', 'lehenga_hip', 'lehenga_length', 'choli_bust', 'choli_waist', 'choli_length', 'choli_shoulder', 'choli_sleeve_length'],
        ],
        'gharara' => [
            'name' => 'Gharara',
            'category' => 'women',
            'description' => 'Tiered flared trouser gathered at the knee.',
            'fields' => ['waist', 'hip', 'length', 'thigh', 'knee', 'bottom'],
        ],
        'sharara' => [
            'name' => 'Sharara',
            'category' => 'women',
            'description' => 'Wide-legged flared trouser.',
            'fields' => ['waist', 'hip', 'length', 'thigh', 'knee', 'bottom'],
        ],
        'kurti' => [
            'name' => 'Kurti',
            'category' => 'women',
            'description' => 'Short or mid-length tunic.',
            'fields' => ['bust', 'waist', 'hip', 'shoulder', 'kurti_length', 'sleeve_length', 'neck', 'armhole'],
        ],
        'blouse_choli' => [
            'name' => 'Blouse / Choli',
            'category' => 'women',
            'description' => 'Fitted top worn with a saree or lehenga.',
            'fields' => ['bust', 'waist', 'shoulder', 'sleeve_length', 'armhole', 'blouse_length', 'neck'],
        ],
        'abaya' => [
            'name' => 'Abaya',
            'category' => 'women',
            'description' => 'Long loose overdress.',
            'fields' => ['bust', 'shoulder', 'length', 'sleeve_length', 'armhole'],
        ],
        'burqa' => [
            'name' => 'Burqa',
            'category' => 'women',
            'description' => 'Full-length cover with an optional hood.',
            'fields' => ['bust', 'shoulder', 'length', 'sleeve_length', 'armhole', 'hood_length'],
        ],
        'petticoat' => [
            'name' => 'Petticoat',
            'category' => 'women',
            'description' => 'Under-skirt worn beneath a saree or lehenga.',
            'fields' => ['waist', 'hip', 'length'],
        ],
        'frock' => [
            'name' => 'Frock',
            'category' => 'women',
            'description' => 'Flared dress.',
            'fields' => ['bust', 'waist', 'hip', 'shoulder', 'frock_length', 'sleeve_length', 'armhole'],
        ],
        'kids_shalwar_kameez' => [
            'name' => 'Kids Shalwar Kameez',
            'category' => 'children',
            'description' => "Children's two-piece suit.",
            'fields' => ['chest', 'waist', 'hip', 'shoulder', 'kameez_length', 'sleeve_length', 'neck', 'armhole', 'shalwar_length', 'thigh', 'bottom'],
        ],
        'kids_kurta' => [
            'name' => 'Kids Kurta',
            'category' => 'children',
            'description' => "Children's tunic.",
            'fields' => ['chest', 'waist', 'shoulder', 'kurta_length', 'sleeve_length', 'neck', 'armhole'],
        ],
        'kids_frock' => [
            'name' => 'Kids Frock',
            'category' => 'children',
            'description' => "Children's flared dress.",
            'fields' => ['chest', 'waist', 'shoulder', 'frock_length', 'sleeve_length', 'armhole'],
        ],
        'kids_trouser' => [
            'name' => 'Kids Trouser',
            'category' => 'children',
            'description' => "Children's trouser.",
            'fields' => ['waist', 'hip', 'length', 'inseam', 'thigh', 'bottom'],
        ],
        'kids_pajama' => [
            'name' => 'Kids Pajama',
            'category' => 'children',
            'description' => "Children's straight-cut trouser.",
            'fields' => ['waist', 'hip', 'length', 'inseam', 'thigh', 'bottom'],
        ],
    ];

    /**
     * Every template, resolved: fields carry their label, unit-agnostic type,
     * help text and optionality.
     *
     * @return array<string, array{key: string, name: string, category: string, category_label: string, description: string, unit: string, fields: array<int, array{code: string, label: string, type: string, help: ?string, required: bool}>}>
     */
    public static function all(): array
    {
        $resolved = [];

        foreach (self::TEMPLATES as $key => $template) {
            $resolved[$key] = [
                'key' => $key,
                'name' => $template['name'],
                'category' => $template['category'],
                'category_label' => self::CATEGORIES[$template['category']] ?? ucfirst($template['category']),
                'description' => $template['description'],
                'unit' => self::DEFAULT_UNIT,
                'fields' => array_map(fn (string $code) => self::field($code), $template['fields']),
            ];
        }

        return $resolved;
    }

    /** @return array<string, mixed>|null */
    public static function find(string $key): ?array
    {
        return self::all()[$key] ?? null;
    }

    /** @return string[] */
    public static function keys(): array
    {
        return array_keys(self::TEMPLATES);
    }

    /** @return array<string, string> */
    public static function categories(): array
    {
        return self::CATEGORIES;
    }

    /**
     * The measurement dictionary, exposed for tests and future tooling.
     *
     * @return array<string, array{label: string, help?: string}>
     */
    public static function measurements(): array
    {
        return self::MEASUREMENTS;
    }

    /** @return array{code: string, label: string, type: string, help: ?string, required: bool} */
    private static function field(string $code): array
    {
        $definition = self::MEASUREMENTS[$code] ?? null;

        if ($definition === null) {
            throw new \LogicException("Unknown garment catalog measurement code '{$code}'.");
        }

        return [
            'code' => $code,
            'label' => $definition['label'],
            'type' => 'number',
            'help' => $definition['help'] ?? null,
            'required' => false,
        ];
    }
}
