<?php

namespace App\Http\Requests\Products;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\Services\CompanyScope;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreateProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        if ($user === null) {
            return false;
        }

        $auth = app(AuthorizationService::class);

        // Creating is not editing: the catalog has a distinct products.create
        // permission, and the route gate uses it too.
        return $auth->catalogAllows($user) || $auth->currentCompanyAllows($user, 'products.create');
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            // Optional for inline creation: a cashier should not have to invent a
            // SKU mid-sale, so the server derives one when it is omitted.
            'sku' => 'nullable|string|max:100',
            'barcode' => [
                'nullable', 'string', 'max:100',
                Rule::unique('products', 'barcode')
                    ->whereNull('deleted_at')
                    ->where('company_id', app(CompanyScope::class)->id()),
            ],
            'category_id' => 'nullable|integer|exists:product_categories,id',
            'description' => 'nullable|string|max:2000',
            'base_unit_id' => 'required|string|max:50',
            'track_inventory' => 'boolean',
            'low_stock_threshold' => 'nullable|numeric|min:0',
            'supplier_name' => 'nullable|string|max:255',
            'location' => 'nullable|string|max:100',
            'stock_quantity' => 'nullable|numeric|min:0',
            'default_purchase_cost' => 'nullable|numeric|min:0',
            'allow_negative_stock' => 'boolean',
            'selling_units' => 'nullable|array',
            'selling_units.*.name' => 'required_with:selling_units|string|max:100',
            'selling_units.*.sale_price' => 'required_with:selling_units|numeric|min:0',
            'selling_units.*.quantity' => 'nullable|numeric|min:0.01',
            'selling_units.*.is_default' => 'nullable|boolean',
            'selling_units.*.unit_id' => 'nullable|string|max:50',
            // Packaging levels (optional — products without packaging use legacy model)
            'packaging' => 'nullable|array',
            'packaging.*.container_unit_id' => 'required_with:packaging|integer|exists:product_units,id',
            'packaging.*.contains_unit_id' => 'required_with:packaging|integer|exists:product_units,id|different:packaging.*.container_unit_id',
            'packaging.*.quantity' => 'required_with:packaging|numeric|min:0.01',
            'packaging.*.level' => 'required_with:packaging|integer|min:1',
        ];
    }
}
