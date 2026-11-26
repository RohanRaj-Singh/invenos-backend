<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Medium/weak duplicate candidates found while publishing a product.
 *
 * Nothing is auto-merged: a suggestion is recorded so the user can choose
 * "use the existing template", "create a separate template", or "skip".
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('template_publish_suggestions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('template_id')->constrained('product_templates')->cascadeOnDelete();
            $table->string('reason', 40);
            $table->string('status', 20)->default('pending');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['product_id', 'template_id']);
            $table->index(['organization_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('template_publish_suggestions');
    }
};
