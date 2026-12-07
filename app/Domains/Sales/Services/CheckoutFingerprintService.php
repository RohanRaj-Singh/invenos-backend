<?php

namespace App\Domains\Sales\Services;

use App\Domains\Sales\DTOs\CreateSaleData;

class CheckoutFingerprintService
{
    /**
     * Hash the normalized checkout intent. Invoice/date are intentionally
     * excluded because the server may generate them independently on retry.
     */
    public function fromData(CreateSaleData $data, bool $bypassStockCheck = false): string
    {
        $items = collect($data->items)->map(fn ($item) => [
            'product_id' => (int) $item->productId,
            'selling_unit_id' => $item->sellingUnitId,
            'custom_unit_id' => $item->customUnitId,
            'packaging_quantity' => $this->number($item->packagingQuantity),
            'base_unit_quantity' => $this->number($item->baseUnitQuantity),
            'base_quantity' => $this->number($item->baseQuantity),
            'packaging_name' => $item->packagingName,
            'unit_price' => $this->number($item->unitPrice),
            'total' => $this->number($item->total),
            'discount_pct' => $this->number($item->discountPct),
            'discount_amount' => $this->number($item->discountAmount),
            'manual_price_override' => $item->manualPriceOverride,
            'category' => $item->category,
        ])->sortBy(fn ($item) => json_encode($item))->values()->all();

        $payload = [
            'customer_id' => (int) $data->customerId,
            'customer_name' => $data->customerName,
            'items' => $items,
            'discount' => $this->number($data->discount),
            'amount_paid' => $this->number($data->amountPaid),
            'payment_method' => $data->paymentMethod,
            'payment_status' => $data->paymentStatus,
            'source' => $data->source,
            'bypass_stock_check' => $bypassStockCheck,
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

        if (array_is_list($value)) {
            return array_map(fn ($item) => $this->normalize($item), $value);
        }

        ksort($value);

        return array_map(fn ($item) => $this->normalize($item), $value);
    }
}
