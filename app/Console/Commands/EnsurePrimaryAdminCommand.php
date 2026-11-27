<?php

namespace App\Console\Commands;

use App\Models\PlatformAdmin;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class EnsurePrimaryAdminCommand extends Command
{
    protected $signature = 'platform:ensure-primary-admin {--email= : Email of the user to make primary} {--user= : User id to make primary}';

    protected $description = 'Ensure exactly one protected primary platform administrator exists';

    public function handle(): int
    {
        $email = $this->option('email') ?: config('invenos.primary_admin_email');
        $userId = $this->option('user');

        $user = null;

        if ($userId !== null) {
            $user = User::query()->whereKey((int) $userId)->whereNull('deleted_at')->first();
        } elseif ($email) {
            $user = User::query()->where('email', $email)->whereNull('deleted_at')->first();
        }

        if ($user === null) {
            $user = User::query()
                ->whereNull('deleted_at')
                ->whereIn('id', PlatformAdmin::query()->pluck('user_id'))
                ->orderBy('id')
                ->first();
        }

        if ($user === null) {
            $user = User::query()->whereNull('deleted_at')->orderBy('id')->first();
        }

        if ($user === null) {
            $this->error('No user exists to promote. Create a user first.');

            return self::FAILURE;
        }

        if (! $user->active) {
            $this->error("User {$user->id} is inactive; refusing to promote.");

            return self::FAILURE;
        }

        DB::transaction(function () use ($user) {
            PlatformAdmin::query()->where('user_id', '!=', $user->id)->where('is_primary', true)
                ->update(['is_primary' => false]);

            PlatformAdmin::query()->updateOrCreate(
                ['user_id' => $user->id],
                ['is_primary' => true],
            );
        });

        $this->info("Primary platform administrator: {$user->name} <{$user->email}> (id {$user->id}).");

        return self::SUCCESS;
    }
}
