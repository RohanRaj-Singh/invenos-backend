<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Stock is stored in a product's base unit. Weight and volume bases (kg, litre)
 * need sub-cent precision — 1 gram is 0.001 kg — so the quantity columns must
 * carry four decimals. Prices are untouched.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->decimal('stock_quantity', 16, 4)->default(0)->change();
        });

        Schema::table('company_product_stock', function (Blueprint $table) {
            $table->decimal('stock_quantity', 16, 4)->default(0)->change();
        });

        Schema::table('inventory_transactions', function (Blueprint $table) {
            $table->decimal('quantity', 16, 4)->comment('Signed: + for inflow, - for outflow')->change();
            $table->decimal('running_balance', 16, 4)->change();
            $table->decimal('previous_balance', 16, 4)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->decimal('stock_quantity', 12, 2)->default(0)->change();
        });

        Schema::table('company_product_stock', function (Blueprint $table) {
            $table->decimal('stock_quantity', 12, 2)->default(0)->change();
        });

        Schema::table('inventory_transactions', function (Blueprint $table) {
            $table->decimal('quantity', 12, 2)->comment('Signed: + for inflow, - for outflow')->change();
            $table->decimal('running_balance', 12, 2)->change();
            $table->decimal('previous_balance', 12, 2)->nullable()->change();
        });
    }
};
