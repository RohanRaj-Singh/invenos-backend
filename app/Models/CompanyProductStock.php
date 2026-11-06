<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CompanyProductStock extends Model
{
    use BelongsToCompany;

    protected $table = 'company_product_stock';

    protected $fillable = [
        'company_id',
        'product_id',
        'stock_quantity',
        'uncosted_qty',
        'average_cost',
        'last_purchase_cost',
        'status',
    ];

    protected $casts = [
        'stock_quantity' => 'float',
        'uncosted_qty' => 'float',
        'average_cost' => 'float',
        'last_purchase_cost' => 'float',
    ];

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
