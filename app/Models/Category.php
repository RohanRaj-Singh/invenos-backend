<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Model;

class Category extends Model
{
    use BelongsToOrganization;

    protected $table = 'product_categories';
    protected $fillable = ['organization_id', 'name', 'description', 'industry'];
    public function organization() { return $this->belongsTo(Organization::class); }
    public function products() { return $this->hasMany(Product::class); }
}
