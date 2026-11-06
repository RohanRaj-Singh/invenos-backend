<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class ExpenseCategory extends Model
{
    use BelongsToOrganization;

    protected $fillable = ['organization_id', 'name', 'description', 'color', 'icon', 'active'];
    protected $casts = ['active' => 'boolean'];
    public function organization() { return $this->belongsTo(Organization::class); }
    public function expenses() { return $this->hasMany(Expense::class, 'category_id'); }
}
