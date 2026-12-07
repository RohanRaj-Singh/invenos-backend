<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A flat discount on one line, in rupees.
 *
 * Until now a line could only be discounted by a percentage, because
 * `discount_pct` was the only field. A cashier who wants "Rs 50 off this one"
 * had to work out the percentage themselves — and on a purchase the stored
 * percentage was never applied to the money at all.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sale_items', function (Blueprint $table) {
            $table->decimal('discount_amount', 12, 2)->default(0)->after('discount_pct');
        });

        Schema::table('purchase_bill_items', function (Blueprint $table) {
            $table->decimal('discount_amount', 12, 2)->default(0)->after('discount_pct');
        });
    }

    public function down(): void
    {
        Schema::table('sale_items', function (Blueprint $table) {
            $table->dropColumn('discount_amount');
        });

        Schema::table('purchase_bill_items', function (Blueprint $table) {
            $table->dropColumn('discount_amount');
        });
    }
};
