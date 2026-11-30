<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('warehouse_transfers', function (Blueprint $table) {
            if (! Schema::hasColumn('warehouse_transfers', 'confirmed_by')) {
                $table->foreignId('confirmed_by')->nullable()->after('cancelled_by')->constrained('users')->nullOnDelete();
            }

            if (! Schema::hasColumn('warehouse_transfers', 'confirmed_at')) {
                $table->timestamp('confirmed_at')->nullable()->after('cancelled_at');
            }
        });

        // Collapse the old multi-step lifecycle into send → confirm.
        DB::table('warehouse_transfers')->where('status', 'received')->update(['status' => 'confirmed']);
        DB::table('warehouse_transfers')
            ->whereIn('status', ['dispatched', 'partially_received'])
            ->update(['status' => 'sent']);
        DB::table('warehouse_transfers')
            ->whereIn('status', ['draft', 'ready'])
            ->update(['status' => 'cancelled']);
    }

    public function down(): void
    {
        Schema::table('warehouse_transfers', function (Blueprint $table) {
            if (Schema::hasColumn('warehouse_transfers', 'confirmed_by')) {
                $table->dropForeign(['confirmed_by']);
                $table->dropColumn('confirmed_by');
            }

            if (Schema::hasColumn('warehouse_transfers', 'confirmed_at')) {
                $table->dropColumn('confirmed_at');
            }
        });
    }
};
