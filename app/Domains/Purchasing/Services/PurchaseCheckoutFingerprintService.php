<?php

namespace App\Domains\Purchasing\Services;

use App\Domains\Purchasing\DTOs\CreatePurchaseData;

class PurchaseCheckoutFingerprintService
{
    /**
     * Hash the normalized purchase intent. The invoice reference is excluded:
     * the server generates it, so a retry must not look like a different bill.
     */
    public function fromData(CreatePurchaseData $data): string
    {
        $items = collect($data->items)->map(fn ($item) => [
            'product_id' => (int) $item->productId,
            'purchase_pack_name' => $item->packName,
            'purchase_pack_qty' => $this->number($item->purchasePackQty),
            'purchase_quantity' => $this->number($item->purchaseQuantity),
            'unit_cost' => $this->number($item->unitCost),
            'discount_pct' => $this->number($item->discountPct),
            'discount_amount' => $this->number($item->discountAmount),
        ])->sortBy(fn ($item) => json_encode($item))->values()->all();

        $payload = [
            'supplier_id' => (int) $data->supplierId,
            'date' => $data->date,
            'items' => $items,
            'discount' => $this->number($data->discount),
            'amount_paid' => $this->number($data->amountPaid),
            'payment_method' => $data->paymentMethod,
            'status' => $data->status,
        ];

        return hash('sha256', json_encode($this->normalize($payload), JSON_THROW_ON_ERROR));
    }

    private function number(float|int|string|null $value): ?string
    {
        if ($value === null) {
            return null;
        }

        return rtrim(rtrim(number_format((float) $value, 6, '.', ''), '0'), '.') ?: '0';
    }

    private function normalize(mixed $value): mixed
    {
        if (! is_array($value)) {
            return $value;
        }

        if (! array_is_list($value)) {
            ksort($value);
        }

        return array_map(fn ($item) => $this->normalize($item), $value);
    }
}
