<?php

namespace App\Http\Requests\Sales;

use App\Domains\Company\Services\CompanyScope;
use App\Models\Sale;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreateSaleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $companyId = app(CompanyScope::class)->requireId();
        $existingCheckoutSaleId = $this->input('checkout_idempotency_key')
            ? Sale::forCompany($companyId)
                ->where('checkout_key', $this->input('checkout_idempotency_key'))
                ->value('id')
            : null;

        return [
            'invoice_number' => [
                'nullable', 'string', 'max:50',
                Rule::unique('sales', 'invoice_number')
                    ->where('company_id', $companyId)
                    ->ignore($existingCheckoutSaleId),
            ],
            'checkout_idempotency_key' => 'nullable|string|max:64',
            'customer_id' => 'nullable|integer|exists:contacts,id',
            'salesman_id' => 'nullable|integer|exists:users,id',
            'date' => 'nullable|date',
            'source' => 'nullable|string|in:pos,manual',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.quantity' => 'required|numeric|min:0.01',
            'items.*.packaging_quantity' => 'nullable|numeric|min:0',
            'items.*.packaging_name' => 'nullable|string|max:255',
            'items.*.selling_unit_id' => 'nullable|integer|exists:selling_units,id',
            'items.*.base_unit_quantity' => 'nullable|numeric|min:0',
            'items.*.custom_unit_id' => 'nullable|string|max:50',
            'items.*.unit_price' => 'required|numeric|min:0',
            'items.*.total' => 'required|numeric|min:0',
            'items.*.discount_pct' => 'nullable|numeric|min:0|max:100',
            'items.*.discount_amount' => 'nullable|numeric|min:0',
            'items.*.manual_price_override' => 'nullable|boolean',
            'discount' => 'nullable|numeric|min:0',
            'amount_paid' => 'nullable|numeric|min:0',
            'amount_tendered' => 'nullable|numeric|min:0',
            // Keep the excess as a customer advance instead of handing it back
            // as change. Only meaningful for a sale that has a customer.
            'excess_as_advance' => 'nullable|boolean',
            'with_sale' => 'nullable|boolean',
            'payment_method' => 'nullable|string',
            'payment_status' => 'nullable|in:paid,partial,unpaid',
            'bypass_stock_check' => 'nullable|boolean',
        ];
    }

    protected function prepareForValidation(): void
    {
        $prefix = 'INV-';

        if ($company = app(\App\Domains\Company\CompanyContext::class)->company()) {
            $prefix = app(\App\Domains\Settings\Services\CompanySettingService::class)
                ->get($company)['sales']['invoice_prefix'] ?? $prefix;
        }

        $prefix = rtrim(trim((string) $prefix), '-') ?: 'INV';

        $this->merge([
            'invoice_number' => $this->invoice_number ?? $prefix . '-' . now()->format('ymd') . '-' . str_pad((string) random_int(1, 9999), 4, '0', STR_PAD_LEFT),
            'date' => $this->date ?? now()->format('Y-m-d'),
            'source' => $this->source ?? 'pos',
        ]);
    }
}
