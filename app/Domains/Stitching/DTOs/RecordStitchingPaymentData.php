<?php

namespace App\Domains\Stitching\DTOs;

final class RecordStitchingPaymentData
{
    public function __construct(
        public readonly string $amount,
        public readonly string $method,
        public readonly ?string $date,
        public readonly ?string $reference,
        public readonly ?string $notes,
        public readonly ?string $idempotencyKey,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            amount: (string) $data['amount'],
            method: (string) $data['method'],
            date: $data['date'] ?? null,
            reference: $data['reference'] ?? null,
            notes: $data['notes'] ?? null,
            idempotencyKey: $data['idempotency_key'] ?? null,
        );
    }
}
