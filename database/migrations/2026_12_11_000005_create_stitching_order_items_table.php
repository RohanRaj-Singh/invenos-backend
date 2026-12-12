<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stitching_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stitching_order_id')
                ->constrained('stitching_orders')
                ->cascadeOnDelete();
            $table->foreignId('garment_type_id')
                ->constrained('stitching_garment_types')
                ->restrictOnDelete();
            // Historical name: garment types can be renamed after an order.
            $table->string('garment_name', 100);
            $table->unsignedInteger('quantity')->default(1);
            $table->decimal('unit_price', 12, 2)->default(0);
            $table->decimal('additional_charges', 12, 2)->default(0);
            $table->decimal('discount_amount', 12, 2)->default(0);
            $table->decimal('line_total', 12, 2)->default(0);
            // The profile is a convenience reference only; the snapshot below
            // is what the order keeps. Deleting a profile never touches it.
            $table->foreignId('measurement_profile_id')
                ->nullable()
                ->constrained('stitching_measurement_profiles')
                ->nullOnDelete();
            // Immutable snapshot: [{field_id, code, label, unit, value}].
            $table->json('measurements')->nullable();
            $table->text('fabric_description')->nullable();
            $table->text('design_notes')->nullable();
            $table->text('item_notes')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['stitching_order_id', 'sort_order'], 'stitching_order_items_order_sort_index');
            $table->index('garment_type_id', 'stitching_order_items_garment_type_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stitching_order_items');
    }
};
