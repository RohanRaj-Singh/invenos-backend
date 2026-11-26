<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class Category extends Model
{
    use BelongsToOrganization;

    protected $table = 'product_categories';
    // company_id is deliberately not fillable: ownership is assigned server-side.
    protected $fillable = ['organization_id', 'name', 'description', 'industry'];
    public function organization() { return $this->belongsTo(Organization::class); }
    public function company() { return $this->belongsTo(Company::class); }
    public function products() { return $this->hasMany(Product::class); }
}
