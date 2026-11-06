<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE organizations MODIFY status ENUM('active', 'inactive', 'suspended') NOT NULL DEFAULT 'active'");
    }

    public function down(): void
    {
        DB::table('organizations')
            ->where('status', 'suspended')
            ->update(['status' => 'inactive']);

        DB::statement("ALTER TABLE organizations MODIFY status ENUM('active', 'inactive') NOT NULL DEFAULT 'active'");
    }
};
