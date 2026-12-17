<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffLedgerEntry extends Model
{
    use BelongsToCompany;

    public const ENTRY_TYPES = ['salary', 'production', 'commission', 'advance', 'reimbursement', 'other'];

    public const KINDS = ['earned', 'paid', 'advance', 'returned', 'reversal'];

    /**
     * The only allowed business actions and their stored classification.
     * Arbitrary type × kind combinations are rejected by the service.
     */
    public const ACTIONS = [
        'salary_earned' => ['salary', 'earned'],
        'salary_paid' => ['salary', 'paid'],
        'advance_given' => ['advance', 'advance'],
        'advance_returned' => ['advance', 'returned'],
        'labour_earned' => ['production', 'earned'],
        'labour_paid' => ['production', 'paid'],
        'commission_earned' => ['commission', 'earned'],
        'commission_paid' => ['commission', 'paid'],
        'reimbursement' => ['reimbursement', 'earned'],
        'other_adjustment' => ['other', 'earned'],
    ];

    /** @return array<int, array{0: string, 1: string}> */
    public static function allowedPairs(): array
    {
        return array_values(self::ACTIONS);
    }

    protected $fillable = [
        'company_id', 'staff_profile_id', 'financial_transaction_id',
        'entry_type', 'kind', 'direction', 'amount', 'date', 'description',
        'reference_type', 'reference_id', 'event_key', 'created_by',
        'reversal_of_id', 'reversed_at', 'notes',
    ];

    protected $casts = [
        'amount' => 'float',
        'date' => 'date',
        'reversed_at' => 'datetime',
    ];

    public function staff(): BelongsTo
    {
        return $this->belongsTo(StaffProfile::class, 'staff_profile_id');
    }

    public function financialTransaction(): BelongsTo
    {
        return $this->belongsTo(FinancialTransaction::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function reversalOf(): BelongsTo
    {
        return $this->belongsTo(self::class, 'reversal_of_id');
    }

    /** Signed effect on the staff balance: credit +, debit −. */
    public function signedAmount(): float
    {
        return $this->direction === 'credit' ? (float) $this->amount : -(float) $this->amount;
    }
}
