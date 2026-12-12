<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stitching_measurement_fields', function (Blueprint $table) {
            $table->id();
            $table->foreignId('garment_type_id')
                ->constrained('stitching_garment_types')
                ->restrictOnDelete();
            $table->string('code', 40);
            $table->string('label', 100);
            $table->string('unit', 10)->default('in');
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_required')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['garment_type_id', 'code'], 'stitching_measurement_fields_type_code_unique');
            $table->index(['garment_type_id', 'is_active'], 'stitching_measurement_fields_type_active_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stitching_measurement_fields');
    }
};
