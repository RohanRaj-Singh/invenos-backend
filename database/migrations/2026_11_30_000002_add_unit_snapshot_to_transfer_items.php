<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('warehouse_transfer_items', function (Blueprint $table) {
            if (! Schema::hasColumn('warehouse_transfer_items', 'entered_quantity')) {
                $table->decimal('entered_quantity', 14, 4)->nullable()->after('quantity_requested');
            }

            if (! Schema::hasColumn('warehouse_transfer_items', 'entered_unit_key')) {
                $table->string('entered_unit_key', 100)->nullable()->after('entered_quantity');
            }

            if (! Schema::hasColumn('warehouse_transfer_items', 'entered_unit_id')) {
                $table->string('entered_unit_id', 50)->nullable()->after('entered_unit_key');
            }

            if (! Schema::hasColumn('warehouse_transfer_items', 'entered_unit_name')) {
                $table->string('entered_unit_name', 100)->nullable()->after('entered_unit_id');
            }

            if (! Schema::hasColumn('warehouse_transfer_items', 'conversion_factor')) {
                $table->decimal('conversion_factor', 14, 6)->nullable()->after('entered_unit_name');
            }

            if (! Schema::hasColumn('warehouse_transfer_items', 'stock_unit_id')) {
                $table->string('stock_unit_id', 50)->nullable()->after('conversion_factor');
            }

            if (! Schema::hasColumn('warehouse_transfer_items', 'stock_unit_name')) {
                $table->string('stock_unit_name', 100)->nullable()->after('stock_unit_id');
            }
        });
    }

    public function down(): void
    {
        Schema::table('warehouse_transfer_items', function (Blueprint $table) {
            foreach ([
                'entered_quantity',
                'entered_unit_key',
                'entered_unit_id',
                'entered_unit_name',
                'conversion_factor',
                'stock_unit_id',
                'stock_unit_name',
            ] as $column) {
                if (Schema::hasColumn('warehouse_transfer_items', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
