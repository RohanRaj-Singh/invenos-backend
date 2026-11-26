<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class VerifyOwnershipCommand extends Command
{
    protected $signature = 'inventory:verify-ownership';

    protected $description = 'Assert every product is company-owned and all operational history follows that ownership';

    public function handle(): int
    {
        $rows = [];
        $failures = 0;

        $checks = [
            'products without company_id' => DB::table('products')
                ->whereNull('deleted_at')
                ->whereNull('company_id')
                ->count(),

            'products whose company is in another organization' => DB::table('products')
                ->join('companies', 'companies.id', '=', 'products.company_id')
                ->whereNull('products.deleted_at')
                ->whereColumn('products.organization_id', '!=', 'companies.organization_id')
                ->count(),

            'sale items on another company product' => DB::table('sale_items')
                ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
                ->join('products', 'products.id', '=', 'sale_items.product_id')
                ->whereColumn('sales.company_id', '!=', 'products.company_id')
                ->count(),

            'purchase items on another company product' => DB::table('purchase_bill_items')
                ->join('purchase_bills', 'purchase_bills.id', '=', 'purchase_bill_items.purchase_bill_id')
                ->join('products', 'products.id', '=', 'purchase_bill_items.product_id')
                ->whereColumn('purchase_bills.company_id', '!=', 'products.company_id')
                ->count(),

            'movements on another company product' => DB::table('inventory_transactions')
                ->join('products', 'products.id', '=', 'inventory_transactions.product_id')
                ->whereColumn('inventory_transactions.company_id', '!=', 'products.company_id')
                ->count(),

            'return items on another company product' => DB::table('return_items')
                ->join('returns', 'returns.id', '=', 'return_items.return_id')
                ->join('products', 'products.id', '=', 'return_items.product_id')
                ->whereColumn('returns.company_id', '!=', 'products.company_id')
                ->count(),

            'stock rows on another company product' => DB::table('company_product_stock')
                ->join('products', 'products.id', '=', 'company_product_stock.product_id')
                ->whereColumn('company_product_stock.company_id', '!=', 'products.company_id')
                ->count(),

            'sale items whose selling unit belongs to another product' => DB::table('sale_items')
                ->join('selling_units', 'selling_units.id', '=', 'sale_items.selling_unit_id')
                ->whereColumn('selling_units.product_id', '!=', 'sale_items.product_id')
                ->count(),
        ];

        foreach ($checks as $label => $count) {
            $rows[] = [$label, $count];
            $failures += $count;
        }

        $this->table(['Check', 'Count'], $rows);

        if ($failures > 0) {
            $this->error("Ownership verification failed: {$failures} issue(s).");

            return self::FAILURE;
        }

        $this->info('Ownership verification passed.');

        return self::SUCCESS;
    }
}
