<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->foreignId('organization_id')->nullable()->after('category_id')->constrained('organizations')->restrictOnDelete();
            $table->index(['organization_id', 'status']);
        });

        Schema::table('product_categories', function (Blueprint $table) {
            $table->foreignId('organization_id')->nullable()->after('id')->constrained('organizations')->restrictOnDelete();
            $table->index('organization_id');
        });

        Schema::table('expense_categories', function (Blueprint $table) {
            $table->foreignId('organization_id')->nullable()->after('id')->constrained('organizations')->restrictOnDelete();
            $table->index('organization_id');
        });

        Schema::table('return_reasons', function (Blueprint $table) {
            $table->foreignId('organization_id')->nullable()->after('id')->constrained('organizations')->restrictOnDelete();
            $table->index(['organization_id', 'type', 'code']);
        });

        Schema::table('contacts', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('id')->constrained('companies')->restrictOnDelete();
            $table->index('company_id');
        });

        Schema::table('sales', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('id')->constrained('companies')->restrictOnDelete();
            $table->index(['company_id', 'date']);
            $table->index(['company_id', 'customer_id']);
            $table->index(['company_id', 'invoice_number']);
        });

        Schema::table('purchase_bills', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('id')->constrained('companies')->restrictOnDelete();
            $table->index(['company_id', 'date']);
            $table->index(['company_id', 'supplier_id']);
            $table->index(['company_id', 'invoice_ref']);
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('id')->constrained('companies')->restrictOnDelete();
            $table->index(['company_id', 'date']);
            $table->index(['company_id', 'expense_number']);
        });

        Schema::table('returns', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('id')->constrained('companies')->restrictOnDelete();
            $table->index(['company_id', 'return_date']);
            $table->index(['company_id', 'type']);
            $table->index(['company_id', 'return_number']);
        });

        Schema::table('financial_transactions', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('id')->constrained('companies')->restrictOnDelete();
            $table->index(['company_id', 'date']);
            $table->index(['company_id', 'contact_id']);
            $table->index(['company_id', 'event_key']);
        });

        Schema::table('inventory_transactions', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('id')->constrained('companies')->restrictOnDelete();
            $table->index(['company_id', 'date']);
            $table->index(['company_id', 'product_id']);
        });

        Schema::table('consultations', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('id')->constrained('companies')->restrictOnDelete();
            $table->index(['company_id', 'visit_date']);
        });

        Schema::table('prescriptions', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('id')->constrained('companies')->restrictOnDelete();
            $table->index(['company_id', 'date']);
        });

        Schema::create('company_product_stock', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->decimal('stock_quantity', 12, 2)->default(0);
            $table->decimal('uncosted_qty', 14, 4)->default(0);
            $table->decimal('average_cost', 14, 6)->nullable();
            $table->decimal('last_purchase_cost', 14, 6)->nullable();
            $table->enum('status', ['in-stock', 'low-stock', 'out-of-stock'])->default('out-of-stock');
            $table->timestamps();

            $table->unique(['company_id', 'product_id']);
            $table->index(['company_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('company_product_stock');

        foreach ([
            'products' => ['organization_id', ['organization_id', 'status']],
            'product_categories' => ['organization_id', ['organization_id']],
            'expense_categories' => ['organization_id', ['organization_id']],
            'return_reasons' => ['organization_id', ['organization_id', 'type', 'code']],
            'contacts' => ['company_id', ['company_id']],
            'sales' => ['company_id', ['company_id', 'date'], ['company_id', 'customer_id'], ['company_id', 'invoice_number']],
            'purchase_bills' => ['company_id', ['company_id', 'date'], ['company_id', 'supplier_id'], ['company_id', 'invoice_ref']],
            'expenses' => ['company_id', ['company_id', 'date'], ['company_id', 'expense_number']],
            'returns' => ['company_id', ['company_id', 'return_date'], ['company_id', 'type'], ['company_id', 'return_number']],
            'financial_transactions' => ['company_id', ['company_id', 'date'], ['company_id', 'contact_id'], ['company_id', 'event_key']],
            'inventory_transactions' => ['company_id', ['company_id', 'date'], ['company_id', 'product_id']],
            'consultations' => ['company_id', ['company_id', 'visit_date']],
            'prescriptions' => ['company_id', ['company_id', 'date']],
        ] as $table => $config) {
            Schema::table($table, function (Blueprint $blueprint) use ($config) {
                $column = $config[0];
                $indexes = array_slice($config, 1);

                $blueprint->dropForeign([$column]);

                foreach ($indexes as $index) {
                    $blueprint->dropIndex($index);
                }

                $blueprint->dropColumn($column);
            });
        }
    }
};
