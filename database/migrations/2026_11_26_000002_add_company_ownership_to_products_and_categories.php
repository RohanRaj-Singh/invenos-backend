<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Company ownership for operational products and their categories.
 *
 * Additive only. `organization_id` and every existing column stay in place so
 * the current adoption model keeps working while the ownership migration is
 * prepared and verified. The unique indexes keyed on the new columns are added
 * in a later migration, after product clones exist.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('organization_id')->constrained()->nullOnDelete();
            $table->foreignId('template_id')->nullable()->after('company_id')->constrained('product_templates')->nullOnDelete();

            $table->index(['company_id', 'status']);
            $table->index('template_id');
        });

        Schema::table('product_categories', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('organization_id')->constrained()->nullOnDelete();
            $table->index('company_id');
        });
    }

    public function down(): void
    {
        Schema::table('product_categories', function (Blueprint $table) {
            $table->dropForeign(['company_id']);
            $table->dropIndex(['company_id']);
            $table->dropColumn('company_id');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropForeign(['template_id']);
            $table->dropForeign(['company_id']);
            $table->dropIndex(['company_id', 'status']);
            $table->dropIndex(['template_id']);
            $table->dropColumn(['company_id', 'template_id']);
        });
    }
};
