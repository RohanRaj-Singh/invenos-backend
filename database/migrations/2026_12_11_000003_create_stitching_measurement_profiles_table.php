<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stitching_measurement_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->restrictOnDelete();
            // A saved profile belongs to an existing Invenos contact. The
            // contact module owns the person; nullOnDelete matches how sales
            // and returns reference contacts, so permanent contact deletion
            // never breaks the shared lifecycle.
            $table->foreignId('contact_id')->nullable()->constrained('contacts')->nullOnDelete();
            $table->foreignId('garment_type_id')
                ->constrained('stitching_garment_types')
                ->restrictOnDelete();
            $table->string('name', 100);
            $table->string('unit', 10)->default('in');
            // Values keyed by the measurement field's stable code.
            $table->json('measurements');
            $table->text('notes')->nullable();
            $table->string('created_by', 255)->nullable();
            $table->timestamps();

            $table->index(['company_id', 'contact_id'], 'stitching_profiles_company_contact_index');
            $table->index(['company_id', 'garment_type_id'], 'stitching_profiles_company_type_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stitching_measurement_profiles');
    }
};
