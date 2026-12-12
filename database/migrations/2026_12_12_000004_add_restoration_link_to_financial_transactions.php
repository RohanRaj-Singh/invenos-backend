<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('financial_transactions', function (Blueprint $table) {
            // The reversal a restoration undoes. Kept separate from
            // reversal_of_id, which stays the link from a reversal to its
            // original, so a restoration is never displayed as a reversal.
            $table->unsignedBigInteger('restoration_of_id')->nullable()->after('reversal_of_id');
            $table->index('restoration_of_id', 'ft_restoration_index');
        });
    }

    public function down(): void
    {
        Schema::table('financial_transactions', function (Blueprint $table) {
            $table->dropIndex('ft_restoration_index');
            $table->dropColumn('restoration_of_id');
        });
    }
};
