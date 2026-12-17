<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Workforce identity, separate from commercial contacts and login users.
 *
 * A row can reference a User (login employee), a Contact (commercial identity
 * reuse) or neither (external worker). The unique keys stop one human from
 * being filed twice per company. Additive only: no existing table changes.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('contact_id')->nullable()->constrained('contacts')->nullOnDelete();
            $table->string('staff_code', 50)->nullable();
            $table->string('display_name');
            $table->string('category', 30)->default('employee');
            $table->string('relationship', 20)->default('internal');
            $table->string('designation')->nullable();
            $table->string('phone', 50)->nullable();
            $table->string('email')->nullable();
            $table->string('cnic', 20)->nullable();
            $table->date('joined_on')->nullable();
            $table->date('left_on')->nullable();
            $table->string('status', 20)->default('active');
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->softDeletes();
            $table->timestamps();

            // MySQL allows many NULLs in a unique key, so unlinked profiles are
            // unrestricted while a linked user/contact can appear only once.
            $table->unique(['company_id', 'user_id']);
            $table->unique(['company_id', 'contact_id']);
            $table->unique(['company_id', 'staff_code']);
            $table->index(['company_id', 'status']);
            $table->index(['company_id', 'category']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_profiles');
    }
};
