<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('warehouse_production_entries', function (Blueprint $table) {
            $table->decimal('entered_quantity', 14, 4)->nullable()->after('quantity');
            $table->string('entered_unit_key', 100)->nullable()->after('entered_quantity');
            $table->string('entered_unit_id', 50)->nullable()->after('entered_unit_key');
            $table->string('entered_unit_name', 100)->nullable()->after('entered_unit_id');
            $table->decimal('conversion_factor', 14, 6)->nullable()->after('entered_unit_name');
            $table->string('stock_unit_id', 50)->nullable()->after('conversion_factor');
        });
    }

    public function down(): void
    {
        Schema::table('warehouse_production_entries', function (Blueprint $table) {
            $table->dropColumn([
                'entered_quantity',
                'entered_unit_key',
                'entered_unit_id',
                'entered_unit_name',
                'conversion_factor',
                'stock_unit_id',
            ]);
        });
    }
};
