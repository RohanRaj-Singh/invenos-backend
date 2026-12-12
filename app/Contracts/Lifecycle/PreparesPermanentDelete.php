<?php

namespace App\Contracts\Lifecycle;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Auth\User;

/**
 * A permanent-delete policy that must prepare dependent records first.
 *
 * Runs after canPermanentDelete() and before forceDelete(), in the same
 * transaction. Implementations detach references (never destroy history)
 * so the record can actually be removed.
 */
interface PreparesPermanentDelete
{
    public function preparePermanentDelete(Model $record, User $user): void;
}
