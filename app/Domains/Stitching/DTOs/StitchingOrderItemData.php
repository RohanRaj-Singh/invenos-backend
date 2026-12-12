<?php

namespace App\Domains\Stitching\DTOs;

final class StitchingOrderItemData
{
    /**
     * @param  array<int, array{field_id?: mixed, value?: mixed}>  $measurements
     */
    public function __construct(
        public readonly int $garmentTypeId,
        public readonly int $quantity,
        public readonly string $unitPrice,
        public readonly string $additionalCharges,
        public readonly string $discountAmount,
        public readonly ?int $measurementProfileId,
        public readonly array $measurements,
        public readonly ?string $fabricDescription,
        public readonly ?string $designNotes,
        public readonly ?string $itemNotes,
        public readonly ?string $saveProfileName,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            garmentTypeId: (int) $data['garment_type_id'],
            quantity: (int) ($data['quantity'] ?? 1),
            unitPrice: (string) ($data['unit_price'] ?? '0'),
            additionalCharges: (string) ($data['additional_charges'] ?? '0'),
            discountAmount: (string) ($data['discount_amount'] ?? '0'),
            measurementProfileId: isset($data['measurement_profile_id']) && $data['measurement_profile_id'] !== ''
                ? (int) $data['measurement_profile_id']
                : null,
            measurements: array_values((array) ($data['measurements'] ?? [])),
            fabricDescription: $data['fabric_description'] ?? null,
            designNotes: $data['design_notes'] ?? null,
            itemNotes: $data['item_notes'] ?? null,
            saveProfileName: isset($data['save_profile_name']) && trim((string) $data['save_profile_name']) !== ''
                ? trim((string) $data['save_profile_name'])
                : null,
        );
    }
}
