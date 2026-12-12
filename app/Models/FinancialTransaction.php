<?php

namespace App\Models;

use App\Domains\Ledger\CashLedgerService;
use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;

class FinancialTransaction extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'contact_id', 'direction', 'type', 'date', 'amount', 'method',
        'reference', 'description', 'linked_sale_id', 'linked_purchase_id',
        'linked_return_id', 'source_type', 'source_id', 'event_key',
        'reversal_of_id', 'restoration_of_id', 'reversed_at', 'created_by', 'collected_by_id',
    ];

    protected $casts = [
        'date' => 'date',
        'amount' => 'float',
        'reversed_at' => 'datetime',
    ];

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }

    public function collectedBy()
    {
        return $this->belongsTo(User::class, 'collected_by_id');
    }

    public function sale()
    {
        return $this->belongsTo(Sale::class, 'linked_sale_id');
    }

    public function purchase()
    {
        return $this->belongsTo(PurchaseBill::class, 'linked_purchase_id');
    }

    public function returnDocument()
    {
        return $this->belongsTo(ReturnModel::class, 'linked_return_id');
    }

    public function reversalOf()
    {
        return $this->belongsTo(self::class, 'reversal_of_id');
    }

    /** The restoration that undoes this reversal, if one exists. */
    public function restoration()
    {
        return $this->hasOne(self::class, 'restoration_of_id');
    }

    /** The reversal this row restores, for restoration rows. */
    public function restorationOf()
    {
        return $this->belongsTo(self::class, 'restoration_of_id');
    }

    public function isCashMovement(): bool
    {
        return CashLedgerService::isCashType($this->type);
    }
}
