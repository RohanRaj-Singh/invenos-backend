<?php

namespace App\Domains\Sales\DTOs;

class CreateSaleData
{
    public function __construct(
        public readonly string $invoiceNumber,
        public readonly int $customerId,
        public readonly string $customerName,
        public readonly string $date,
        public readonly array $items,
        public readonly float $discount,
        public readonly float $amountPaid,
        public readonly string $paymentMethod,
        public readonly string $paymentStatus,
        public readonly string $source,
        public readonly ?string $notes,
        public readonly string $createdBy,
        public readonly ?float $amountTendered = null,
        public readonly bool $excessAsAdvance = false,
    ) {}

    /** Same sale with a different document number (collision retry). */
    public function withInvoiceNumber(string $invoiceNumber): self
    {
        return new self(
            invoiceNumber: $invoiceNumber,
            customerId: $this->customerId,
            customerName: $this->customerName,
            date: $this->date,
            items: $this->items,
            discount: $this->discount,
            amountPaid: $this->amountPaid,
            paymentMethod: $this->paymentMethod,
            paymentStatus: $this->paymentStatus,
            source: $this->source,
            notes: $this->notes,
            createdBy: $this->createdBy,
            amountTendered: $this->amountTendered,
            excessAsAdvance: $this->excessAsAdvance,
        );
    }

    public static function fromRequest(array $data): self
    {
        $customerId = !empty($data['customer_id']) ? (int) $data['customer_id'] : 0;
        $customerName = $data['customer_name'] ?? '';
        if (!$customerName && $customerId > 0) {
            $customerName = \App\Models\Contact::find($customerId)?->name ?? 'Walk-in Customer';
        }
        if (!$customerName) {
            $customerName = 'Walk-in Customer';
        }

        return new self(
            invoiceNumber: $data['invoice_number'],
            customerId: $customerId,
            customerName: $customerName,
            date: $data['date'],
            items: array_map(fn ($item) => SaleItemData::fromArray($item), $data['items'] ?? []),
            discount: (float) ($data['discount'] ?? 0),
            amountPaid: (float) ($data['amount_paid'] ?? 0),
            paymentMethod: $data['payment_method'] ?? 'cash',
            paymentStatus: $data['payment_status'] ?? 'paid',
            source: $data['source'] ?? 'pos',
            notes: $data['notes'] ?? null,
            createdBy: $data['created_by'] ?? 'System',
            amountTendered: isset($data['amount_tendered']) ? (float) $data['amount_tendered'] : null,
            // Money received beyond the bill is either handed back as change or
            // held on the customer's account. The server decides which; the
            // browser only states the operator's choice.
            excessAsAdvance: (bool) ($data['excess_as_advance'] ?? false),
        );
    }
}
