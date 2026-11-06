<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;

class Expense extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'expense_number', 'date', 'category_id', 'amount', 'paid_to',
        'payment_method', 'notes', 'created_by',
    ];
    protected $casts = ['date' => 'date', 'amount' => 'float'];
    public function company() { return $this->belongsTo(Company::class); }
    public function category() { return $this->belongsTo(ExpenseCategory::class); }
}
