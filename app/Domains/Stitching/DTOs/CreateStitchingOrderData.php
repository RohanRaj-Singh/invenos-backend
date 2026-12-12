<?php

namespace App\Domains\Stitching\DTOs;

use App\Domains\Stitching\Enums\Priority;
use Illuminate\Validation\ValidationException;

final class CreateStitchingOrderData
{
    /**
     * @param  StitchingOrderItemData[]  $items
     */
    public function __construct(
        public readonly int $contactId,
        public readonly string $orderDate,
        public readonly Priority $priority,
        public readonly ?string $expectedDeliveryDate,
        public readonly ?int $tailorId,
        public readonly ?string $stitchingChargesOverride,
        public readonly string $additionalCharges,
        public readonly string $discount,
        public readonly ?string $customerInstructions,
        public readonly ?string $internalNotes,
        public readonly array $items,
        public readonly string $advanceAmount,
        public readonly ?string $advanceMethod,
        public readonly ?string $advanceReference,
    ) {}

    public static function fromArray(array $data): self
    {
        $priority = Priority::tryFrom((string) ($data['priority'] ?? Priority::Standard->value));

        if ($priority === null) {
            throw ValidationException::withMessages([
                'priority' => 'Unknown order priority.',
            ]);
        }

        return new self(
            contactId: (int) $data['customer_id'],
            orderDate: (string) $data['order_date'],
            priority: $priority,
            expectedDeliveryDate: isset($data['expected_delivery_date']) && $data['expected_delivery_date'] !== ''
                ? (string) $data['expected_delivery_date']
                : null,
            tailorId: isset($data['tailor_id']) && $data['tailor_id'] !== '' ? (int) $data['tailor_id'] : null,
            stitchingChargesOverride: isset($data['stitching_charges_override']) && trim((string) $data['stitching_charges_override']) !== ''
                ? (string) $data['stitching_charges_override']
                : null,
            additionalCharges: (string) ($data['additional_charges'] ?? '0'),
            discount: (string) ($data['discount'] ?? '0'),
            customerInstructions: $data['customer_instructions'] ?? null,
            internalNotes: $data['internal_notes'] ?? null,
            items: array_values(array_map(
                fn (array $item) => StitchingOrderItemData::fromArray($item),
                (array) ($data['items'] ?? []),
            )),
            advanceAmount: (string) ($data['advance_amount'] ?? '0'),
            advanceMethod: $data['advance_method'] ?? null,
            advanceReference: $data['advance_reference'] ?? null,
        );
    }
}
