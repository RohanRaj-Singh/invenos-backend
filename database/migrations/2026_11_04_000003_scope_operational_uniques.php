<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            $table->dropUnique('sales_invoice_number_unique');
            $table->unique(['company_id', 'invoice_number'], 'sales_company_invoice_unique');
        });

        Schema::table('purchase_bills', function (Blueprint $table) {
            $table->dropUnique('purchase_bills_invoice_ref_unique');
            $table->unique(['company_id', 'invoice_ref'], 'purchase_bills_company_invoice_unique');
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->dropUnique('expenses_expense_number_unique');
            $table->unique(['company_id', 'expense_number'], 'expenses_company_number_unique');
        });

        Schema::table('returns', function (Blueprint $table) {
            $table->dropUnique('returns_return_number_unique');
            $table->unique(['company_id', 'return_number'], 'returns_company_number_unique');
        });

        Schema::table('financial_transactions', function (Blueprint $table) {
            $table->dropUnique('financial_transactions_event_key_unique');
            $table->unique(['company_id', 'event_key'], 'financial_transactions_company_event_unique');
        });

        Schema::table('product_categories', function (Blueprint $table) {
            $table->dropUnique('product_categories_name_unique');
            $table->unique(['organization_id', 'name'], 'product_categories_organization_name_unique');
        });

        Schema::table('expense_categories', function (Blueprint $table) {
            $table->dropUnique('expense_categories_name_unique');
            $table->unique(['organization_id', 'name'], 'expense_categories_organization_name_unique');
        });

        Schema::table('return_reasons', function (Blueprint $table) {
            $table->dropUnique('return_reasons_type_code_unique');
            $table->unique(['organization_id', 'type', 'code'], 'return_reasons_organization_type_code_unique');
        });
    }

    public function down(): void
    {
        Schema::table('return_reasons', function (Blueprint $table) {
            $table->dropUnique('return_reasons_organization_type_code_unique');
            $table->unique(['type', 'code'], 'return_reasons_type_code_unique');
        });

        Schema::table('expense_categories', function (Blueprint $table) {
            $table->dropUnique('expense_categories_organization_name_unique');
            $table->unique('name', 'expense_categories_name_unique');
        });

        Schema::table('product_categories', function (Blueprint $table) {
            $table->dropUnique('product_categories_organization_name_unique');
            $table->unique('name', 'product_categories_name_unique');
        });

        Schema::table('financial_transactions', function (Blueprint $table) {
            $table->dropUnique('financial_transactions_company_event_unique');
            $table->unique('event_key', 'financial_transactions_event_key_unique');
        });

        Schema::table('returns', function (Blueprint $table) {
            $table->dropUnique('returns_company_number_unique');
            $table->unique('return_number', 'returns_return_number_unique');
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->dropUnique('expenses_company_number_unique');
            $table->unique('expense_number', 'expenses_expense_number_unique');
        });

        Schema::table('purchase_bills', function (Blueprint $table) {
            $table->dropUnique('purchase_bills_company_invoice_unique');
            $table->unique('invoice_ref', 'purchase_bills_invoice_ref_unique');
        });

        Schema::table('sales', function (Blueprint $table) {
            $table->dropUnique('sales_company_invoice_unique');
            $table->unique('invoice_number', 'sales_invoice_number_unique');
        });
    }
};
