<?php

namespace App\Domains\Printing;

/**
 * The documents Invenos can produce, and what each one can do.
 *
 * A document type is the unit of configuration: it owns its print profiles, its
 * default paper format and the layouts that make sense for it. The registry is
 * the single place a new document type is added — renderers, controllers and
 * the settings UI read it rather than branching on document names.
 *
 * A document type is only listed here if the transaction model actually
 * supports it. Showing a "Quotation" option that nothing can produce would be a
 * control that does nothing.
 */
final class DocumentTypes
{
    /**
     * @return array<string, array{
     *   id: string, label: string, category: string, description: string,
     *   layouts: string[], defaultLayout: string,
     *   formats: string[], defaultFormat: string,
     * }>
     */
    public static function all(): array
    {
        return [
            'sale-invoice' => [
                'id' => 'sale-invoice',
                'label' => 'Sales Invoice',
                'category' => 'Sales',
                'description' => 'A sale as a full invoice or a counter receipt.',
                // A sale profile can be a sheet invoice or a thermal receipt;
                // the paper size is a profile choice, not a separate document.
                'layouts' => ['classic', 'compact', 'thermal'],
                'defaultLayout' => 'classic',
                'formats' => ['a4', 'a5', 'letter', 'thermal-80', 'thermal-58'],
                'defaultFormat' => 'a4',
            ],
            'sale-return' => [
                'id' => 'sale-return',
                'label' => 'Sales Return',
                'category' => 'Sales',
                'description' => 'Credit document for goods returned by a customer.',
                'layouts' => ['classic', 'compact'],
                'defaultLayout' => 'classic',
                'formats' => ['a4', 'a5', 'letter'],
                'defaultFormat' => 'a4',
            ],
            'purchase-bill' => [
                'id' => 'purchase-bill',
                'label' => 'Purchase Bill',
                'category' => 'Purchases',
                'description' => 'Goods-received document for a supplier delivery.',
                'layouts' => ['classic', 'compact'],
                'defaultLayout' => 'classic',
                'formats' => ['a4', 'a5', 'letter'],
                'defaultFormat' => 'a4',
            ],
            'purchase-return' => [
                'id' => 'purchase-return',
                'label' => 'Purchase Return',
                'category' => 'Purchases',
                'description' => 'Debit document for goods returned to a supplier.',
                'layouts' => ['classic', 'compact'],
                'defaultLayout' => 'classic',
                'formats' => ['a4', 'a5', 'letter'],
                'defaultFormat' => 'a4',
            ],
            'payment-receipt' => [
                'id' => 'payment-receipt',
                'label' => 'Payment Receipt',
                'category' => 'Payments',
                'description' => 'Acknowledgement of money received or paid.',
                'layouts' => ['classic', 'thermal'],
                'defaultLayout' => 'classic',
                'formats' => ['a4', 'thermal-80', 'thermal-58'],
                'defaultFormat' => 'a4',
            ],
            'stitching-receipt' => [
                'id' => 'stitching-receipt',
                'label' => 'Stitching Order Receipt',
                'category' => 'Stitching',
                'description' => 'Customer copy of a stitching order: garments, measurements, balance and terms.',
                // A sheet receipt for the customer file and a thermal slip for
                // the counter. The thermal layout is a separate document, not
                // the A4 page shrunk.
                'layouts' => ['classic', 'compact', 'thermal'],
                'defaultLayout' => 'classic',
                'formats' => ['a4', 'a5', 'letter', 'thermal-80', 'thermal-58'],
                'defaultFormat' => 'a4',
            ],
        ];
    }

    public static function find(string $id): ?array
    {
        return self::all()[$id] ?? null;
    }

    /** @return array<string, array<string, mixed>> grouped for the settings overview */
    public static function grouped(): array
    {
        $groups = [];

        foreach (self::all() as $type) {
            $groups[$type['category']][] = $type;
        }

        return $groups;
    }

    /**
     * The layout to render, or the type's default when the profile asks for one
     * the type does not support.
     */
    public static function resolveLayout(string $documentType, ?string $layout): string
    {
        $type = self::find($documentType);

        if ($type === null) {
            return 'classic';
        }

        return in_array($layout, $type['layouts'], true) ? $layout : $type['defaultLayout'];
    }

    /**
     * Whether a type can print on a format.
     *
     * Legacy thermal aliases (2-inch, 3-inch) are accepted when their canonical
     * millimetre width is supported, so old profiles stay editable.
     */
    public static function supportsFormat(string $documentType, string $format): bool
    {
        $type = self::find($documentType);

        if ($type === null) {
            return false;
        }

        return in_array(PaperFormats::canonicalId($format), $type['formats'], true);
    }

    /**
     * The paper format to render on, or the type's default when the profile
     * asks for one the type cannot use.
     */
    public static function resolveFormat(string $documentType, ?string $format): string
    {
        $type = self::find($documentType);

        if ($type === null) {
            return 'a4';
        }

        return $format !== null && self::supportsFormat($documentType, $format)
            ? $format
            : $type['defaultFormat'];
    }
}
