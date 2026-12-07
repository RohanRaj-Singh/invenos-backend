<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Purchase bills had no idempotency guard: a double tap on a slow tablet
 * created two bills, doubling stock and the payable. This mirrors the sales
 * columns so a retried submit replays the first bill instead of creating one.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('purchase_bills', function (Blueprint $table) {
            $table->string('checkout_key', 64)->nullable()->after('invoice_ref');
            $table->string('checkout_fingerprint', 64)->nullable()->after('checkout_key');
            $table->unique(['company_id', 'checkout_key'], 'purchase_bills_company_checkout_key_unique');
        });
    }

    public function down(): void
    {
        Schema::table('purchase_bills', function (Blueprint $table) {
            $table->dropUnique('purchase_bills_company_checkout_key_unique');
            $table->dropColumn(['checkout_key', 'checkout_fingerprint']);
        });
    }
};
