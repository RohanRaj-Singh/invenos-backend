<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Organization catalog templates.
 *
 * A template is a reusable snapshot used to create company-owned products. It
 * carries no stock, no cost and no history. Deleting a template never affects a
 * product that was cloned from it.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('name', 255);
            $table->string('sku', 100)->nullable();
            $table->string('barcode', 100)->nullable();
            $table->string('category_name', 100)->nullable();
            $table->text('description')->nullable();
            $table->string('image_url', 500)->nullable();
            $table->string('base_unit_id', 50)->default('piece');
            $table->boolean('track_inventory')->default(true);
            $table->boolean('is_active')->default(true);
            $table->timestamp('retired_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('source_product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['organization_id', 'is_active']);
            $table->index('sku');
            $table->index('barcode');
        });

        Schema::create('product_template_selling_units', function (Blueprint $table) {
            $table->id();
            $table->foreignId('template_id')->constrained('product_templates')->cascadeOnDelete();
            $table->string('name', 100);
            $table->string('unit_id', 50);
            $table->decimal('quantity', 12, 4);
            $table->decimal('sale_price', 12)->default(0);
            $table->string('barcode', 100)->nullable();
            $table->string('sku', 100)->nullable();
            $table->boolean('is_default')->default(false);
            $table->unsignedBigInteger('product_unit_id')->nullable();
            $table->timestamps();

            $table->index('template_id');
        });

        Schema::create('product_template_packaging', function (Blueprint $table) {
            $table->id();
            $table->foreignId('template_id')->constrained('product_templates')->cascadeOnDelete();
            $table->foreignId('container_unit_id')->constrained('product_units');
            $table->foreignId('contains_unit_id')->constrained('product_units');
            $table->decimal('quantity', 12, 4);
            $table->unsignedTinyInteger('level');
            $table->timestamps();

            $table->index('template_id');
            $table->unique(['template_id', 'container_unit_id', 'contains_unit_id'], 'template_packaging_unique_pair');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_template_packaging');
        Schema::dropIfExists('product_template_selling_units');
        Schema::dropIfExists('product_templates');
    }
};
