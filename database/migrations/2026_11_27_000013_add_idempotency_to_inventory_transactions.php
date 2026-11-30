<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('inventory_transactions', function (Blueprint $table) {
            $table->string('idempotency_key', 100)->nullable()->after('reference_id');
            $table->unique(['company_id', 'idempotency_key'], 'inventory_company_idempotency_unique');
        });
    }

    public function down(): void
    {
        Schema::table('inventory_transactions', function (Blueprint $table) {
            $table->dropUnique('inventory_company_idempotency_unique');
            $table->dropColumn('idempotency_key');
        });
    }
};
