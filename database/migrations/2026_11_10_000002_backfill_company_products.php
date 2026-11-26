<?php

use Illuminate\Database\Migrations\Migration;

/**
 * Retired: the company-product adoption model was replaced by company-owned
 * products (products.company_id). There is nothing to backfill.
 *
 * The company_products table is intentionally left in place for the one-time
 * ownership migration (`inventory:migrate-ownership`), which reads it as one of
 * several ownership witnesses. It has no runtime consumers.
 */
return new class extends Migration
{
    public function up(): void
    {
        // no-op — adoption is obsolete
    }

    public function down(): void
    {
        // no-op
    }
};
