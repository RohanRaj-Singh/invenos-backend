<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class PurchaseBill extends Model
{
    use BelongsToCompany, SoftDeletes;

    protected $fillable = [
        'company_id', 'invoice_ref', 'checkout_key', 'checkout_fingerprint',
        'supplier_id', 'supplier_name', 'date',
        'subtotal', 'discount', 'total_amount', 'amount_paid', 'amount_tendered', 'change_amount', 'outstanding_balance',
        'return_total', 'return_status',
        'payment_status', 'status', 'notes', 'created_by',
        'delete_reason', 'deleted_by',
    ];
    protected $casts = [
        'date' => 'date',
        'subtotal' => 'float', 'discount' => 'float', 'total_amount' => 'float',
        'amount_paid' => 'float', 'amount_tendered' => 'float', 'change_amount' => 'float',
        'outstanding_balance' => 'float',
        'return_total' => 'float',
    ];
    public function company() { return $this->belongsTo(Company::class); }
    public function supplier() { return $this->belongsTo(Contact::class, 'supplier_id'); }
    public function items() { return $this->hasMany(PurchaseBillItem::class); }
    public function deletedBy() { return $this->belongsTo(User::class, 'deleted_by'); }

    /**
     * Returns referencing this purchase bill.
     */
    public function returns(): MorphMany
    {
        return $this->morphMany(ReturnModel::class, 'reference');
    }

    /** Legacy PRET- documents are return credits unless a return references them. */
    public function scopeLegacyReturnCredits(Builder $query): Builder
    {
        return $query->where('invoice_ref', 'like', 'PRET-%')
            ->whereNotExists(function ($sub) {
                $sub->selectRaw('1')->from('returns')
                    ->whereColumn('returns.reference_id', 'purchase_bills.id')
                    ->where('returns.reference_type', 'purchase_bill');
            });
    }

    /** Purchases that are bills: everything except legacy return credits. */
    public function scopeRealPurchases(Builder $query): Builder
    {
        return $query->where(function (Builder $q) {
            $q->where('invoice_ref', 'not like', 'PRET-%')
                ->orWhereExists(function ($sub) {
                    $sub->selectRaw('1')->from('returns')
                        ->whereColumn('returns.reference_id', 'purchase_bills.id')
                        ->where('returns.reference_type', 'purchase_bill');
                });
        });
    }
}
