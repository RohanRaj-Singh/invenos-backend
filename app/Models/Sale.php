<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Sale extends Model
{
    use BelongsToCompany, SoftDeletes;

    protected $fillable = [
        'company_id', 'salesman_id', 'cashier_id', 'invoice_number', 'checkout_key', 'checkout_fingerprint', 'source', 'date', 'customer_id', 'customer_name',
        'subtotal', 'discount', 'grand_total', 'amount_paid', 'amount_tendered', 'change_amount', 'advance_amount',
        'outstanding_balance', 'return_total', 'return_status',
        'payment_status', 'notes', 'created_by',
        'delete_reason', 'deleted_by',
    ];

    protected $casts = [
        'date' => 'date',
        'subtotal' => 'float', 'discount' => 'float', 'grand_total' => 'float',
        'amount_paid' => 'float', 'amount_tendered' => 'float', 'change_amount' => 'float',
        'advance_amount' => 'float',
        'outstanding_balance' => 'float',
        'return_total' => 'float',
    ];

    public function company() { return $this->belongsTo(Company::class); }
    public function salesman() { return $this->belongsTo(User::class, 'salesman_id')->withTrashed(); }
    public function cashier() { return $this->belongsTo(User::class, 'cashier_id')->withTrashed(); }
    public function customer() { return $this->belongsTo(Contact::class, 'customer_id'); }
    public function items() { return $this->hasMany(SaleItem::class); }
    public function financialTransactions() { return $this->hasMany(FinancialTransaction::class, 'linked_sale_id'); }
    public function deletedBy() { return $this->belongsTo(User::class, 'deleted_by'); }

    /**
     * Returns referencing this sale.
     */
    public function returns(): MorphMany
    {
        return $this->morphMany(ReturnModel::class, 'reference');
    }

    /**
     * Legacy RET- documents are return credits, unless a return document
     * references them (then the prefix was just part of a normal invoice).
     */
    public function scopeLegacyReturnCredits(Builder $query): Builder
    {
        return $query->where('invoice_number', 'like', 'RET-%')
            ->whereNotExists(function ($sub) {
                $sub->selectRaw('1')->from('returns')
                    ->whereColumn('returns.reference_id', 'sales.id')
                    ->where('returns.reference_type', 'sale');
            });
    }

    /** Sales that are invoices: everything except legacy return credits. */
    public function scopeRealSales(Builder $query): Builder
    {
        return $query->where(function (Builder $q) {
            $q->where('invoice_number', 'not like', 'RET-%')
                ->orWhereExists(function ($sub) {
                    $sub->selectRaw('1')->from('returns')
                        ->whereColumn('returns.reference_id', 'sales.id')
                        ->where('returns.reference_type', 'sale');
                });
        });
    }
}
