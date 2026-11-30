<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('warehouse_transfers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->restrictOnDelete();
            $table->foreignId('source_company_id')->constrained('companies')->restrictOnDelete();
            $table->foreignId('destination_company_id')->constrained('companies')->restrictOnDelete();
            $table->string('transfer_number', 50);
            $table->string('status', 30)->default('draft');
            $table->string('idempotency_key', 100)->nullable();
            $table->text('notes')->nullable();
            $table->decimal('total_transfer_value', 14, 2)->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('dispatched_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('cancelled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('ready_at')->nullable();
            $table->timestamp('dispatched_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->text('short_close_reason')->nullable();
            $table->timestamps();

            $table->unique(['source_company_id', 'transfer_number']);
            $table->unique(['source_company_id', 'idempotency_key']);
            $table->index(['source_company_id', 'status']);
            $table->index(['destination_company_id', 'status']);
            $table->index(['organization_id', 'created_at']);
        });

        Schema::create('warehouse_transfer_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('transfer_id')->constrained('warehouse_transfers')->restrictOnDelete();
            $table->unsignedInteger('line_number');
            $table->foreignId('source_product_id')->constrained('products')->restrictOnDelete();
            $table->foreignId('destination_product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->string('product_name');
            $table->string('source_sku', 100);
            $table->string('source_unit_id', 50);
            $table->string('source_unit_name');
            $table->decimal('quantity_requested', 14, 4);
            $table->decimal('quantity_dispatched', 14, 4)->default(0);
            $table->decimal('quantity_received', 14, 4)->default(0);
            $table->decimal('quantity_damaged', 14, 4)->default(0);
            $table->decimal('quantity_missing', 14, 4)->default(0);
            $table->decimal('quantity_rejected', 14, 4)->default(0);
            $table->decimal('quantity_resolved', 14, 4)->default(0);
            $table->decimal('transfer_unit_cost', 14, 6)->nullable();
            $table->string('destination_unit_id', 50)->nullable();
            $table->string('destination_unit_name')->nullable();
            $table->decimal('destination_unit_factor', 14, 6)->nullable();
            $table->decimal('destination_unit_cost', 14, 6)->nullable();
            $table->unsignedBigInteger('source_inventory_transaction_id')->nullable();
            $table->foreign('source_inventory_transaction_id', 'wti_source_inventory_fk')
                ->references('id')->on('inventory_transactions')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['transfer_id', 'line_number']);
            $table->index('source_product_id');
            $table->index('destination_product_id');
        });

        Schema::create('warehouse_transfer_receipts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('transfer_id')->constrained('warehouse_transfers')->restrictOnDelete();
            $table->string('receipt_key', 100);
            $table->foreignId('received_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('received_at');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['transfer_id', 'receipt_key'], 'wt_receipt_key_unique');
            $table->index(['transfer_id', 'received_at'], 'wt_receipts_received_at_index');
        });

        Schema::create('warehouse_transfer_receipt_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('receipt_id')->constrained('warehouse_transfer_receipts')->restrictOnDelete();
            $table->foreignId('transfer_item_id')->constrained('warehouse_transfer_items')->restrictOnDelete();
            $table->decimal('quantity_received', 14, 4)->default(0);
            $table->decimal('quantity_damaged', 14, 4)->default(0);
            $table->decimal('quantity_missing', 14, 4)->default(0);
            $table->decimal('quantity_rejected', 14, 4)->default(0);
            $table->decimal('destination_quantity_received', 14, 4)->default(0);
            $table->decimal('destination_unit_factor', 14, 6)->nullable();
            $table->decimal('destination_unit_cost', 14, 6)->nullable();
            $table->unsignedBigInteger('destination_inventory_transaction_id')->nullable();
            $table->foreign('destination_inventory_transaction_id', 'wtri_destination_inventory_fk')
                ->references('id')->on('inventory_transactions')->nullOnDelete();
            $table->boolean('purchase_cost_applied')->default(false);
            $table->decimal('selling_price_update', 14, 4)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['receipt_id', 'transfer_item_id'], 'wt_receipt_items_receipt_item_unique');
        });

        Schema::create('warehouse_transfer_cancellations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('transfer_id')->constrained('warehouse_transfers')->restrictOnDelete();
            $table->string('cancellation_key', 100);
            $table->foreignId('cancelled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('cancelled_at');
            $table->text('reason');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['transfer_id', 'cancellation_key'], 'wt_cancellation_key_unique');
        });

        Schema::create('warehouse_transfer_cancellation_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cancellation_id')->constrained('warehouse_transfer_cancellations')->restrictOnDelete();
            $table->foreignId('transfer_item_id')->constrained('warehouse_transfer_items')->restrictOnDelete();
            $table->decimal('quantity_cancelled', 14, 4);
            $table->decimal('original_transfer_unit_cost', 14, 6);
            $table->unsignedBigInteger('source_inventory_transaction_id')->nullable();
            $table->foreign('source_inventory_transaction_id', 'wtci_source_inventory_fk')
                ->references('id')->on('inventory_transactions')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('warehouse_transfer_discrepancies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('transfer_id')->constrained('warehouse_transfers')->restrictOnDelete();
            $table->foreignId('transfer_item_id')->constrained('warehouse_transfer_items')->restrictOnDelete();
            $table->foreignId('receipt_item_id')->nullable()->constrained('warehouse_transfer_receipt_items')->nullOnDelete();
            $table->string('type', 20);
            $table->decimal('quantity', 14, 4);
            $table->foreignId('owner_company_id')->nullable()->constrained('companies')->nullOnDelete();
            $table->string('status', 20)->default('pending');
            $table->string('resolution', 40)->nullable();
            $table->text('reason')->nullable();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->unsignedBigInteger('inventory_transaction_id')->nullable();
            $table->foreign('inventory_transaction_id', 'wtd_inventory_transaction_fk')
                ->references('id')->on('inventory_transactions')->nullOnDelete();
            $table->timestamps();

            $table->index(['transfer_id', 'status'], 'wt_discrepancies_transfer_status_index');
            $table->index(['transfer_item_id', 'type'], 'wt_discrepancies_item_type_index');
        });

        Schema::create('company_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('transfer_id')->nullable()->constrained('warehouse_transfers')->nullOnDelete();
            $table->string('event_key', 150);
            $table->string('type', 50);
            $table->string('title');
            $table->text('body');
            $table->string('url');
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->unique(['company_id', 'user_id', 'event_key'], 'company_notifications_event_unique');
            $table->index(['company_id', 'user_id', 'read_at'], 'company_notifications_inbox_index');
        });

        Schema::table('inventory_transactions', function (Blueprint $table) {
            $table->enum('type', [
                'purchase', 'sale', 'return', 'sale-return', 'purchase-return',
                'adjustment', 'damage', 'consumption', 'production', 'production-reversal',
                'transfer-out', 'transfer-in', 'transfer-cancel',
            ])->change();

            $table->foreignId('transfer_id')->nullable()->constrained('warehouse_transfers')->nullOnDelete();
            $table->foreignId('transfer_item_id')->nullable()->constrained('warehouse_transfer_items')->nullOnDelete();
            $table->foreignId('transfer_receipt_id')->nullable()->constrained('warehouse_transfer_receipts')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('inventory_transactions', function (Blueprint $table) {
            $table->dropForeign(['transfer_id']);
            $table->dropForeign(['transfer_item_id']);
            $table->dropForeign(['transfer_receipt_id']);
            $table->dropColumn(['transfer_id', 'transfer_item_id', 'transfer_receipt_id']);
            $table->enum('type', [
                'purchase', 'sale', 'return', 'sale-return', 'purchase-return',
                'adjustment', 'damage', 'consumption', 'production', 'production-reversal',
            ])->change();
        });

        Schema::dropIfExists('company_notifications');
        Schema::dropIfExists('warehouse_transfer_discrepancies');
        Schema::dropIfExists('warehouse_transfer_cancellation_items');
        Schema::dropIfExists('warehouse_transfer_cancellations');
        Schema::dropIfExists('warehouse_transfer_receipt_items');
        Schema::dropIfExists('warehouse_transfer_receipts');
        Schema::dropIfExists('warehouse_transfer_items');
        Schema::dropIfExists('warehouse_transfers');
    }
};
