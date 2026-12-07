<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A print profile is a reusable combination of document type, paper format,
 * layout, branding and visibility settings.
 *
 * Profiles are company-scoped: one business's branding and paper stock must not
 * appear on another's documents.
 *
 * `config` holds the structured visibility options the document renderer reads.
 * It is validated on write by PrintProfileService, not free-form JSON.
 *
 * The default profile for a document type is marked by `defaulted_at`. The
 * unique index on it works because MySQL permits many NULLs — so a company can
 * hold any number of ordinary profiles but only one default per type, and that
 * holds even when two users set a default at the same instant.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('print_profiles', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id')->index();
            $table->string('name', 100);
            $table->string('document_type', 50);
            $table->string('paper_format', 30)->default('a4');
            $table->string('layout', 30)->default('classic');
            // Custom dimensions in millimetres, used only when paper_format is 'custom'.
            $table->decimal('custom_width_mm', 7, 2)->nullable();
            $table->decimal('custom_height_mm', 8, 2)->nullable();
            $table->json('config')->nullable();
            $table->timestamp('defaulted_at')->nullable();
            $table->timestamps();

            $table->unique(
                ['company_id', 'document_type', 'defaulted_at'],
                'print_profiles_company_type_default_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('print_profiles');
    }
};
