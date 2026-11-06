<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('organization_user', function (Blueprint $table) {
            $table->string('status', 20)->default('active')->after('role');
            $table->timestamp('invited_at')->nullable()->after('status');
            $table->timestamp('joined_at')->nullable()->after('invited_at');
            $table->timestamp('suspended_at')->nullable()->after('joined_at');
            $table->timestamp('revoked_at')->nullable()->after('suspended_at');

            $table->index(['organization_id', 'status']);
        });

        DB::table('organization_user')->update([
            'joined_at' => DB::raw('created_at'),
        ]);

        // Establish one explicit owner per organization. Existing admins keep
        // admin roles; the lowest-id admin becomes the owner.
        $organizationIds = DB::table('organizations')->pluck('id');

        foreach ($organizationIds as $organizationId) {
            $hasOwner = DB::table('organization_user')
                ->where('organization_id', $organizationId)
                ->where('role', 'owner')
                ->exists();

            if ($hasOwner) {
                continue;
            }

            $candidate = DB::table('organization_user')
                ->where('organization_id', $organizationId)
                ->where('role', 'admin')
                ->orderBy('user_id')
                ->first();

            $candidate ??= DB::table('organization_user')
                ->where('organization_id', $organizationId)
                ->orderBy('user_id')
                ->first();

            if ($candidate !== null) {
                DB::table('organization_user')
                    ->where('id', $candidate->id)
                    ->update(['role' => 'owner']);
            }
        }
    }

    public function down(): void
    {
        DB::table('organization_user')
            ->where('role', 'owner')
            ->update(['role' => 'admin']);

        Schema::table('organization_user', function (Blueprint $table) {
            $table->dropIndex(['organization_id', 'status']);
            $table->dropColumn([
                'status',
                'invited_at',
                'joined_at',
                'suspended_at',
                'revoked_at',
            ]);
        });
    }
};
