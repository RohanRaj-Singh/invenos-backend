<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('platform_admins', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->boolean('is_primary')->default(false);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            // At most one primary administrator. A generated column that is 1 for
            // the primary row and NULL otherwise lets a unique index enforce it
            // while still allowing any number of non-primary rows.
            $table->tinyInteger('primary_slot')->nullable()->storedAs('IF(is_primary = 1, 1, NULL)');
            $table->unique('primary_slot');
        });

        // Bootstrap: promote existing legacy platform admins. The primary is the
        // lowest-id administrator; an explicit override is available through
        // `platform:ensure-primary-admin`.
        $admins = DB::table('users')
            ->where('role', 'admin')
            ->whereNull('deleted_at')
            ->orderBy('id')
            ->pluck('id');

        $primaryId = $admins->first();

        foreach ($admins as $userId) {
            DB::table('platform_admins')->insert([
                'user_id' => $userId,
                'is_primary' => $userId === $primaryId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('platform_admins');
    }
};
