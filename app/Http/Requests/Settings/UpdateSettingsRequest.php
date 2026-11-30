<?php

namespace App\Http\Requests\Settings;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'business' => 'nullable|array',
            'business.business_name' => 'nullable|string|max:255',
            'business.currency' => 'nullable|string|max:10',
            'business.currency_symbol' => 'nullable|string|max:10',
            'business.timezone' => 'nullable|string|max:50',
            'business.address' => 'nullable|string|max:500',
            'business.phone' => 'nullable|string|max:50',
            'business.email' => 'nullable|email|max:255',
            'business.website' => 'nullable|string|max:255',
            'business.description' => 'nullable|string|max:1000',
            'business.date_format' => 'nullable|string|max:20',
            'business.time_format' => 'nullable|string|in:12h,24h',
            'pos' => 'nullable|array',
            'pos.default_payment_method' => 'nullable|string|in:cash,card,transfer,easypaisa,jazzcash',
            'pos.receipt_size' => 'nullable|string|in:58mm,80mm,a4',
            'pos.enable_hold_sales' => 'nullable|boolean',
            'inventory' => 'nullable|array',
            'inventory.allow_negative_stock' => 'nullable|boolean',
            'inventory.low_stock_threshold' => 'nullable|numeric|min:0',
            'sales' => 'nullable|array',
            'sales.invoice_prefix' => 'nullable|string|max:20',
            'purchases' => 'nullable|array',
            'purchases.purchase_prefix' => 'nullable|string|max:20',
            'production' => 'nullable|array',
            'production.update_purchase_price_from_cost' => 'nullable|boolean',
            'accounting' => 'nullable|array',
            'accounting.non_restocking_return_cogs' => 'nullable|string|in:retain,reverse',
            'accounting.positive_adjustment_valuation' => 'nullable|string|in:average,enter_cost,uncosted',
            'backup' => 'nullable|array',
            'backup.enabled' => 'nullable|boolean',
            'backup.frequency' => 'nullable|string|in:daily,weekly,monthly',
            'backup.time' => ['nullable', 'string', 'regex:/^([01]\d|2[0-3]):[0-5]\d$/'],
            'backup.timezone' => 'nullable|string|max:50',
            'backup.retain_daily' => 'nullable|integer|min:1|max:365',
            'backup.retain_weekly' => 'nullable|integer|min:1|max:104',
            'backup.retain_monthly' => 'nullable|integer|min:1|max:60',
            'backup.retain_safety' => 'nullable|integer|min:1|max:30',
            'backup.encrypt' => 'nullable|boolean',
            'receipt' => 'nullable|array',
            'receipt.*' => 'nullable',
            'receipt.header_text' => 'nullable|string|max:500',
            'receipt.footer_text' => 'nullable|string|max:500',
            'receipt.terms_conditions' => 'nullable|string|max:2000',
            'receipt.purchase_title' => 'nullable|string|max:100',
            'receipt.sale_title' => 'nullable|string|max:100',
            'receipt.paper_size' => 'nullable|string|in:A4,A5,58mm,80mm',
            'receipt.show_business_name' => 'nullable|boolean',
            'receipt.show_phone' => 'nullable|boolean',
            'receipt.show_business_address' => 'nullable|boolean',
        ];
    }
}
