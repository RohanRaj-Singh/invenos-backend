<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('warehouse_production_entries')) {
            $indexes = collect(Schema::getIndexes('warehouse_production_entries'))->pluck('name');

            if (! $indexes->contains('wpe_company_product_date_index')) {
                Schema::table('warehouse_production_entries', function (Blueprint $table) {
                    $table->index(['company_id', 'product_id', 'production_date'], 'wpe_company_product_date_index');
                });
            }

            return;
        }

        Schema::create('warehouse_production_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->restrictOnDelete();
            $table->string('entry_number', 50);
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->date('production_date');
            $table->decimal('quantity', 14, 4);
            $table->decimal('base_cost', 14, 2)->default(0);
            $table->decimal('packaging_cost', 14, 2)->default(0);
            $table->decimal('labour_cost', 14, 2)->default(0);
            $table->decimal('other_cost', 14, 2)->default(0);
            $table->decimal('total_cost', 14, 2);
            $table->decimal('unit_cost', 14, 6);
            $table->decimal('previous_stock_quantity', 14, 4)->nullable();
            $table->decimal('previous_average_cost', 14, 6)->nullable();
            $table->decimal('previous_uncosted_qty', 14, 4)->nullable();
            $table->string('status', 20)->default('posted');
            $table->foreignId('inventory_transaction_id')->nullable()->constrained('inventory_transactions')->nullOnDelete();
            $table->string('idempotency_key', 100)->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('posted_at')->nullable();
            $table->timestamp('reversed_at')->nullable();
            $table->foreignId('reversed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('reverse_reason')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['company_id', 'entry_number'], 'wpe_company_entry_unique');
            $table->unique(['company_id', 'idempotency_key'], 'wpe_company_idempotency_unique');
            $table->index(['company_id', 'status'], 'wpe_company_status_index');
            $table->index(['company_id', 'product_id', 'production_date'], 'wpe_company_product_date_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('warehouse_production_entries');
    }
};
