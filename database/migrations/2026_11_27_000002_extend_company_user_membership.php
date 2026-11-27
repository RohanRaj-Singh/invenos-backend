<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('company_user', function (Blueprint $table) {
            $table->string('status', 20)->default('active')->after('role');
            $table->timestamp('invited_at')->nullable()->after('status');
            $table->timestamp('joined_at')->nullable()->after('invited_at');
            $table->timestamp('suspended_at')->nullable()->after('joined_at');
            $table->timestamp('revoked_at')->nullable()->after('suspended_at');
            $table->json('permission_overrides')->nullable()->after('revoked_at');
            $table->decimal('max_discount_pct', 5, 2)->nullable()->after('permission_overrides');

            $table->index(['company_id', 'status']);
        });

        // Existing memberships are active and joined when the pivot was created.
        DB::table('company_user')->update([
            'status' => 'active',
            'joined_at' => DB::raw('created_at'),
        ]);
    }

    public function down(): void
    {
        Schema::table('company_user', function (Blueprint $table) {
            $table->dropIndex(['company_id', 'status']);
            $table->dropColumn([
                'status', 'invited_at', 'joined_at', 'suspended_at', 'revoked_at',
                'permission_overrides', 'max_discount_pct',
            ]);
        });
    }
};
