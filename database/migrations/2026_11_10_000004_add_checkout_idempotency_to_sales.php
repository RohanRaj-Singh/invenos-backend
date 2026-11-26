<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            $table->string('checkout_key', 64)->nullable()->after('invoice_number');
            $table->string('checkout_fingerprint', 64)->nullable()->after('checkout_key');
            $table->unique(['company_id', 'checkout_key'], 'sales_company_checkout_key_unique');
        });
    }

    public function down(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            $table->dropUnique('sales_company_checkout_key_unique');
            $table->dropColumn(['checkout_key', 'checkout_fingerprint']);
        });
    }
};
