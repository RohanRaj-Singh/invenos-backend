<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Extends the existing audit log with what a change trail needs:
 * the company it belongs to, the field-level changes, and a request
 * correlation id. No new logging system is introduced.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('organization_id')
                ->constrained()->nullOnDelete();
            $table->json('changes')->nullable()->after('reason');
            $table->string('request_id', 64)->nullable()->after('changes')->index();
        });
    }

    public function down(): void
    {
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropConstrainedForeignId('company_id');
            $table->dropColumn(['changes', 'request_id']);
        });
    }
};
