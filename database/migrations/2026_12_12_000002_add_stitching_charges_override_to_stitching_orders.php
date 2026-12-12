<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stitching_orders', function (Blueprint $table) {
            // A negotiated order-level stitching price. Null means "use the sum
            // of the garment line totals"; stitching_charges always stores the
            // effective value so receipts and reports need no special case.
            $table->decimal('stitching_charges_override', 12, 2)->nullable()->after('stitching_charges');
        });
    }

    public function down(): void
    {
        Schema::table('stitching_orders', function (Blueprint $table) {
            $table->dropColumn('stitching_charges_override');
        });
    }
};
