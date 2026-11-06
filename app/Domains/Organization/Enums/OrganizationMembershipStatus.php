<?php

namespace App\Domains\Organization\Enums;

enum OrganizationMembershipStatus: string
{
    case Active = 'active';
    case Suspended = 'suspended';
    case Revoked = 'revoked';

    public function label(): string
    {
        return match ($this) {
            self::Active => 'Active',
            self::Suspended => 'Suspended',
            self::Revoked => 'Revoked',
        };
    }

    public function isActive(): bool
    {
        return $this === self::Active;
    }
}
