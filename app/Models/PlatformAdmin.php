<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlatformAdmin extends Model
{
    protected $fillable = ['user_id', 'is_primary', 'created_by'];

    protected $casts = ['is_primary' => 'boolean'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public static function isPlatformAdmin(int $userId): bool
    {
        return static::query()->where('user_id', $userId)->exists();
    }

    public static function isPrimary(int $userId): bool
    {
        return static::query()->where('user_id', $userId)->where('is_primary', true)->exists();
    }
}
