<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * SKU uniqueness follows product ownership.
 *
 * Once products are company-owned, two companies may legitimately hold the same
 * SKU (they are independent products cloned from the same template). Uniqueness
 * therefore moves from (organization_id, sku) to (company_id, sku).
 *
 * Products with a NULL company_id (not-yet-migrated catalog rows) are exempt;
 * MySQL treats NULLs as distinct in a unique index.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropUnique('products_organization_sku_unique');
            $table->unique(['company_id', 'sku'], 'products_company_sku_unique');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropUnique('products_company_sku_unique');
            $table->unique(['organization_id', 'sku'], 'products_organization_sku_unique');
        });
    }
};
