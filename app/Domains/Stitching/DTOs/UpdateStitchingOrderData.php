<?php

namespace App\Domains\Stitching\DTOs;

final class UpdateStitchingOrderData
{
    /**
     * @param  StitchingOrderItemData[]  $items
     */
    public function __construct(
        public readonly array $items,
        public readonly ?string $stitchingChargesOverride,
        public readonly string $additionalCharges,
        public readonly string $discount,
        public readonly ?string $customerInstructions,
        public readonly ?string $internalNotes,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            items: array_values(array_map(
                fn (array $item) => StitchingOrderItemData::fromArray($item),
                (array) ($data['items'] ?? []),
            )),
            stitchingChargesOverride: isset($data['stitching_charges_override']) && trim((string) $data['stitching_charges_override']) !== ''
                ? (string) $data['stitching_charges_override']
                : null,
            additionalCharges: (string) ($data['additional_charges'] ?? '0'),
            discount: (string) ($data['discount'] ?? '0'),
            customerInstructions: $data['customer_instructions'] ?? null,
            internalNotes: $data['internal_notes'] ?? null,
        );
    }
}
