<?php

namespace App\Http\Requests\Purchases;

use App\Domains\Company\Services\CompanyScope;
use App\Models\PurchaseBill;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreatePurchaseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $companyId = app(CompanyScope::class)->requireId();
        $existingCheckoutBillId = $this->input('checkout_idempotency_key')
            ? PurchaseBill::forCompany($companyId)
                ->where('checkout_key', $this->input('checkout_idempotency_key'))
                ->value('id')
            : null;

        return [
            'invoice_ref' => [
                'nullable', 'string', 'max:50',
                Rule::unique('purchase_bills', 'invoice_ref')
                    ->where('company_id', $companyId)
                    ->ignore($existingCheckoutBillId),
            ],
            'checkout_idempotency_key' => 'nullable|string|max:64',
            'supplier_id' => 'required|integer|exists:contacts,id',
            'date' => 'required|date',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.purchase_pack_qty' => 'required|numeric|min:0',
            'items.*.purchase_quantity' => 'required|numeric|min:0.01',
            'items.*.purchase_pack_name' => 'nullable|string|max:255',
            'items.*.unit_cost' => 'required|numeric|min:0',
            'items.*.discount_pct' => 'nullable|numeric|min:0|max:100',
            'items.*.discount_amount' => 'nullable|numeric|min:0',
            // Explicit amount tendered. Without it an empty field silently
            // became a fully unpaid bill, which is a payable nobody chose.
            'amount_paid' => 'nullable|numeric|min:0',
            'amount_tendered' => 'nullable|numeric|min:0',
            // Posted by the bill UI; without these rules validated() dropped both,
            // so a bill-level discount was never persisted and every cash row was
            // recorded as cash regardless of the method chosen.
            'discount' => 'nullable|numeric|min:0',
            'payment_method' => 'nullable|string|max:50',
            'payment_status' => 'nullable|in:paid,partial,unpaid',
            'status' => 'nullable|in:received,pending',
        ];
    }

    /**
     * The reference belongs to the server: a client timestamp let a retry slip
     * past the unique rule and create a second bill.
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->invoice_ref) && trim($this->invoice_ref) !== '') {
            return;
        }

        $this->merge([
            'invoice_ref' => 'PUR-' . now()->format('ymd') . '-' . str_pad((string) random_int(1, 9999), 4, '0', STR_PAD_LEFT),
        ]);
    }
}
