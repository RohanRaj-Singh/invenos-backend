<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            $table->foreignId('salesman_id')->nullable()->after('company_id')->constrained('users')->nullOnDelete();
            $table->foreignId('cashier_id')->nullable()->after('salesman_id')->constrained('users')->nullOnDelete();
            $table->index('salesman_id');
            $table->index('cashier_id');
        });

        Schema::table('financial_transactions', function (Blueprint $table) {
            $table->foreignId('collected_by_id')->nullable()->after('created_by')->constrained('users')->nullOnDelete();
            $table->index('collected_by_id');
        });

        // Best-effort historical attribution: an exact username match is reliable;
        // anything else is left null rather than guessed.
        if (Schema::hasTable('users')) {
            DB::statement('
                UPDATE sales s
                JOIN users u ON u.username = s.created_by
                SET s.salesman_id = u.id
                WHERE s.salesman_id IS NULL
            ');
        }
    }

    public function down(): void
    {
        Schema::table('financial_transactions', function (Blueprint $table) {
            $table->dropForeign(['collected_by_id']);
            $table->dropIndex(['collected_by_id']);
            $table->dropColumn('collected_by_id');
        });

        Schema::table('sales', function (Blueprint $table) {
            $table->dropForeign(['cashier_id']);
            $table->dropForeign(['salesman_id']);
            $table->dropIndex(['cashier_id']);
            $table->dropIndex(['salesman_id']);
            $table->dropColumn(['salesman_id', 'cashier_id']);
        });
    }
};
