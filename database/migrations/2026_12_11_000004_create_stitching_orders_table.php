<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stitching_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->restrictOnDelete();
            $table->string('order_number', 40);
            $table->unsignedInteger('order_sequence');
            // The contact is the customer record; the name and phone are
            // snapshots so a receipt never changes when the contact is edited.
            $table->foreignId('contact_id')->nullable()->constrained('contacts')->nullOnDelete();
            $table->string('customer_name', 255);
            $table->string('customer_phone', 50)->nullable();
            // Tailors are Invenos users; assignment never creates membership.
            $table->foreignId('tailor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('tailor_name', 255)->nullable();
            $table->date('order_date');
            $table->date('expected_delivery_date');
            $table->string('priority', 20)->default('standard');
            $table->string('production_status', 30)->default('received');
            $table->string('payment_status', 20)->default('unpaid');
            $table->decimal('stitching_charges', 12, 2)->default(0);
            $table->decimal('additional_charges', 12, 2)->default(0);
            $table->decimal('discount', 12, 2)->default(0);
            $table->decimal('total_amount', 12, 2)->default(0);
            $table->decimal('paid_amount', 12, 2)->default(0);
            $table->decimal('outstanding_balance', 12, 2)->default(0);
            $table->text('customer_instructions')->nullable();
            $table->text('internal_notes')->nullable();
            // Terms as they read when the order was taken. Company settings
            // may change later; this receipt must not.
            $table->text('terms_snapshot')->nullable();
            $table->timestamp('tailor_assigned_at')->nullable();
            $table->text('tailor_notes')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->string('cancellation_reason', 255)->nullable();
            $table->string('created_by', 255)->nullable();
            $table->timestamps();

            $table->unique(['company_id', 'order_number'], 'stitching_orders_company_number_unique');
            $table->unique(['company_id', 'order_sequence'], 'stitching_orders_company_sequence_unique');
            $table->index(['company_id', 'order_date'], 'stitching_orders_company_date_index');
            $table->index(['company_id', 'production_status'], 'stitching_orders_company_status_index');
            $table->index(['company_id', 'payment_status'], 'stitching_orders_company_payment_index');
            $table->index(['company_id', 'expected_delivery_date'], 'stitching_orders_company_delivery_index');
            $table->index(['company_id', 'contact_id'], 'stitching_orders_company_contact_index');
            $table->index(['company_id', 'tailor_id'], 'stitching_orders_company_tailor_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stitching_orders');
    }
};
