<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stitching_order_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stitching_order_id')
                ->constrained('stitching_orders')
                ->cascadeOnDelete();
            // status_changed, delivery_date_changed, tailor_assigned,
            // measurements_updated, charges_updated, payment_recorded,
            // payment_reversed, cancelled, created, note_added
            $table->string('type', 30);
            $table->string('from_value', 100)->nullable();
            $table->string('to_value', 100)->nullable();
            $table->json('meta')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('created_at')->nullable();

            $table->index(['stitching_order_id', 'type', 'created_at'], 'stitching_events_order_type_created_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stitching_order_events');
    }
};
