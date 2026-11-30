<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CompanyNotification extends Model
{
    protected $fillable = [
        'company_id', 'user_id', 'transfer_id', 'event_key',
        'type', 'title', 'body', 'url', 'read_at',
    ];

    protected $casts = ['read_at' => 'datetime'];

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function transfer()
    {
        return $this->belongsTo(WarehouseTransfer::class, 'transfer_id');
    }
}
