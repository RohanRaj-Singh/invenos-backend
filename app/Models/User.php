<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Spatie\Permission\Traits\HasRoles;

#[Fillable(['name', 'username', 'email', 'password', 'phone', 'role', 'active'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasRoles, Notifiable, SoftDeletes;

    protected static function booted(): void
    {
        static::forceDeleting(function (User $user) {
            if (CommissionCalculation::where('user_id', $user->id)->exists()) {
                throw new \RuntimeException(
                    'Cannot permanently delete a user with commission history.',
                );
            }
        });
    }

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'active' => 'boolean',
        ];
    }

    public function isAdmin(): bool
    {
        return PlatformAdmin::isPlatformAdmin($this->id);
    }

    public function isPrimaryAdmin(): bool
    {
        return PlatformAdmin::isPrimary($this->id);
    }

    public function platformAdmin()
    {
        return $this->hasOne(PlatformAdmin::class);
    }

    public function scopeActive($query)
    {
        return $query->where('active', true);
    }

    public function auditLogs()
    {
        return $this->hasMany(AuditLog::class);
    }

    public function organizations(): BelongsToMany
    {
        return $this->belongsToMany(Organization::class)
            ->withPivot('role', 'status', 'invited_at', 'joined_at', 'suspended_at', 'revoked_at')
            ->withTimestamps();
    }

    public function companies(): BelongsToMany
    {
        return $this->belongsToMany(Company::class)
            ->withPivot(['role', 'status', 'invited_at', 'joined_at', 'suspended_at', 'revoked_at', 'permission_overrides', 'max_discount_pct'])
            ->withTimestamps();
    }
}
