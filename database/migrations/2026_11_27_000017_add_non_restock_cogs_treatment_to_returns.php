<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('returns', function (Blueprint $table) {
            // Snapshot of the company policy used when this return was completed.
            // Null on legacy rows is interpreted as the historical default: retain.
            $table->string('non_restock_cogs_treatment', 20)->nullable()->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('returns', function (Blueprint $table) {
            $table->dropColumn('non_restock_cogs_treatment');
        });
    }
};
