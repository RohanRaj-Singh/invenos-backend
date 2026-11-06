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
            $table->string('role', 20)->default('member')->after('user_id');
        });

        $adminIds = DB::table('users')
            ->where('role', 'admin')
            ->pluck('id');

        if ($adminIds->isNotEmpty()) {
            DB::table('organization_user')
                ->whereIn('user_id', $adminIds)
                ->update(['role' => 'admin']);
        }
    }

    public function down(): void
    {
        Schema::table('organization_user', function (Blueprint $table) {
            $table->dropColumn('role');
        });
    }
};
