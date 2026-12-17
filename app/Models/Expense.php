<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Expense extends Model
{
    use BelongsToCompany, SoftDeletes;

    protected $fillable = [
        'company_id', 'expense_number', 'date', 'category_id', 'amount', 'paid_to',
        'payment_method', 'notes', 'created_by', 'delete_reason', 'deleted_by',
    ];
    protected $casts = ['date' => 'date', 'amount' => 'float'];
    public function company() { return $this->belongsTo(Company::class); }
    public function category() { return $this->belongsTo(ExpenseCategory::class); }
    public function deletedBy() { return $this->belongsTo(User::class, 'deleted_by'); }
}
