<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $duplicates = DB::table('products')
            ->select('organization_id', 'sku', DB::raw('COUNT(*) as aggregate'))
            ->whereNotNull('organization_id')
            ->whereNotNull('sku')
            ->groupBy('organization_id', 'sku')
            ->having('aggregate', '>', 1)
            ->get();

        foreach ($duplicates as $duplicate) {
            $ids = DB::table('products')
                ->where('organization_id', $duplicate->organization_id)
                ->where('sku', $duplicate->sku)
                ->orderBy('id')
                ->pluck('id')
                ->all();

            array_shift($ids);

            foreach ($ids as $id) {
                $suffix = '-dup-' . $id;
                $candidate = substr((string) $duplicate->sku, 0, max(1, 100 - strlen($suffix))) . $suffix;
                $counter = 1;

                while (DB::table('products')
                    ->where('organization_id', $duplicate->organization_id)
                    ->where('sku', $candidate)
                    ->where('id', '!=', $id)
                    ->exists()) {
                    $suffix = '-dup-' . $id . '-' . $counter++;
                    $candidate = substr((string) $duplicate->sku, 0, max(1, 100 - strlen($suffix))) . $suffix;
                }

                DB::table('products')->where('id', $id)->update(['sku' => $candidate]);
            }
        }

        Schema::table('products', function (Blueprint $table) {
            $table->unique(['organization_id', 'sku'], 'products_organization_sku_unique');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropUnique('products_organization_sku_unique');
        });
    }
};
