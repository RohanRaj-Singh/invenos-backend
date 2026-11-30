<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The dashboard groups cash collections by payment method and sums outstanding
 * balances. Neither is indexed today, so both are full scans of the company's
 * history on every dashboard load.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('financial_transactions', function (Blueprint $table) {
            $table->index(['company_id', 'type', 'method'], 'financial_transactions_company_type_method_index');
        });

        Schema::table('sales', function (Blueprint $table) {
            $table->index(['company_id', 'outstanding_balance'], 'sales_company_outstanding_index');
        });

        Schema::table('purchase_bills', function (Blueprint $table) {
            $table->index(['company_id', 'outstanding_balance'], 'purchase_bills_company_outstanding_index');
        });
    }

    public function down(): void
    {
        Schema::table('financial_transactions', function (Blueprint $table) {
            $table->dropIndex('financial_transactions_company_type_method_index');
        });

        Schema::table('sales', function (Blueprint $table) {
            $table->dropIndex('sales_company_outstanding_index');
        });

        Schema::table('purchase_bills', function (Blueprint $table) {
            $table->dropIndex('purchase_bills_company_outstanding_index');
        });
    }
};
