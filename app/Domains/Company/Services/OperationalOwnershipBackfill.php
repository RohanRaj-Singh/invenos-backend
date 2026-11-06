<?php

namespace App\Domains\Company\Services;

use App\Models\Company;
use App\Models\Organization;
use App\Models\Product;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class OperationalOwnershipBackfill
{
    /**
     * Assign existing operational records to the default organization/company
     * and seed company-specific inventory balances.
     *
     * @return array<string, int>
     */
    public function run(): array
    {
        $organization = Organization::query()
            ->where('code', 'DEFAULT')
            ->first()
            ?? Organization::query()->orderBy('id')->first();

        if ($organization === null) {
            Log::warning('Operational ownership backfill skipped: no organization exists.');

            return [];
        }

        $company = Company::query()
            ->where('organization_id', $organization->id)
            ->where('code', 'MAIN')
            ->first()
            ?? Company::query()
                ->where('organization_id', $organization->id)
                ->orderBy('id')
                ->first();

        if ($company === null) {
            Log::warning('Operational ownership backfill skipped: no company exists.');

            return [];
        }

        $counts = [];

        foreach (['products', 'product_categories', 'expense_categories', 'return_reasons'] as $table) {
            $counts[$table] = DB::table($table)
                ->whereNull('organization_id')
                ->update(['organization_id' => $organization->id]);
        }

        foreach ([
            'contacts',
            'sales',
            'purchase_bills',
            'expenses',
            'returns',
            'financial_transactions',
            'inventory_transactions',
            'consultations',
            'prescriptions',
        ] as $table) {
            $counts[$table] = DB::table($table)
                ->whereNull('company_id')
                ->update(['company_id' => $company->id]);
        }

        $counts['company_product_stock'] = $this->backfillStock($company);

        return $counts;
    }

    private function backfillStock(Company $company): int
    {
        $count = 0;
        $now = now();

        Product::query()
            ->withTrashed()
            ->withArchived()
            ->orderBy('id')
            ->chunkById(500, function ($products) use ($company, $now, &$count) {
                $rows = $products->map(fn (Product $product) => [
                    'company_id' => $company->id,
                    'product_id' => $product->id,
                    'stock_quantity' => $product->stock_quantity ?? 0,
                    'uncosted_qty' => $product->uncosted_qty ?? 0,
                    'average_cost' => $product->average_cost,
                    'last_purchase_cost' => $product->last_purchase_cost,
                    'status' => $product->status ?? 'out-of-stock',
                    'created_at' => $now,
                    'updated_at' => $now,
                ])->all();

                if ($rows === []) {
                    return;
                }

                DB::table('company_product_stock')->upsert(
                    $rows,
                    ['company_id', 'product_id'],
                    [
                        'stock_quantity',
                        'uncosted_qty',
                        'average_cost',
                        'last_purchase_cost',
                        'status',
                        'updated_at',
                    ],
                );

                $count += count($rows);
            });

        return $count;
    }
}
