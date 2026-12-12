<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stitching_garment_types', function (Blueprint $table) {
            // Identifies a garment created from the starter catalog. Null for
            // every custom garment, so existing rows are unaffected.
            $table->string('catalog_key', 60)->nullable()->after('code');
        });

        Schema::table('stitching_garment_types', function (Blueprint $table) {
            // MySQL allows many NULLs in a unique index: custom types stay
            // unlimited while one company cannot install a template twice.
            $table->unique(['company_id', 'catalog_key'], 'stitching_garment_types_company_catalog_unique');
        });

        Schema::table('stitching_measurement_fields', function (Blueprint $table) {
            $table->string('help_text', 255)->nullable()->after('unit');
        });
    }

    public function down(): void
    {
        Schema::table('stitching_measurement_fields', function (Blueprint $table) {
            $table->dropColumn('help_text');
        });

        Schema::table('stitching_garment_types', function (Blueprint $table) {
            $table->dropUnique('stitching_garment_types_company_catalog_unique');
        });

        Schema::table('stitching_garment_types', function (Blueprint $table) {
            $table->dropColumn('catalog_key');
        });
    }
};
