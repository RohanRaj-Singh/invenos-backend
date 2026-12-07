<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Money received beyond the bill that the customer asked us to hold on
 * account, instead of handing it back as change.
 *
 * It is stored rather than derived: `amount_paid` is incremented later by
 * every follow-up payment, so `amount_tendered - amount_paid - change` stops
 * being the advance as soon as the invoice is settled in parts.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            $table->decimal('advance_amount', 12, 2)->default(0)->after('change_amount');
        });
    }

    public function down(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            $table->dropColumn('advance_amount');
        });
    }
};
