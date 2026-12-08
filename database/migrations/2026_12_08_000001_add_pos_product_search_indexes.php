<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * POS search reads products by company, ordered by name, and looks barcodes up
 * exactly. Both patterns were unindexed.
 *
 * MySQL 8 / MariaDB can add secondary indexes online, but a very large products
 * table still takes time and temporary disk. Deploy with the usual maintenance
 * window if the catalogue is large.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->index(['company_id', 'name'], 'products_company_id_name_index');
            $table->index(['company_id', 'barcode'], 'products_company_id_barcode_index');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex('products_company_id_name_index');
            $table->dropIndex('products_company_id_barcode_index');
        });
    }
};
