<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Proves every company price override is now the owning product's real price.
 * Run this before retiring the company_selling_unit_prices table.
 */
class VerifyPricesCommand extends Command
{
    protected $signature = 'inventory:verify-prices';

    protected $description = 'Verify company price overrides match each product selling unit price';

    public function handle(): int
    {
        if (! Schema::hasTable('company_selling_unit_prices')) {
            $this->info('No company_selling_unit_prices table to verify.');

            return self::SUCCESS;
        }

        $mismatches = DB::table('company_selling_unit_prices')
            ->join('selling_units', 'selling_units.id', '=', 'company_selling_unit_prices.selling_unit_id')
            ->join('products', 'products.id', '=', 'selling_units.product_id')
            ->whereColumn('products.company_id', 'company_selling_unit_prices.company_id')
            ->whereColumn('selling_units.sale_price', '!=', 'company_selling_unit_prices.price')
            ->count();

        $orphans = DB::table('company_selling_unit_prices')
            ->join('selling_units', 'selling_units.id', '=', 'company_selling_unit_prices.selling_unit_id')
            ->join('products', 'products.id', '=', 'selling_units.product_id')
            ->whereColumn('products.company_id', '!=', 'company_selling_unit_prices.company_id')
            ->count();

        $this->table(['Check', 'Count'], [
            ['overrides not applied to the owning product price', $mismatches],
            ['overrides on a company that does not own the product', $orphans],
        ]);

        if ($mismatches + $orphans > 0) {
            $this->error('Price parity failed. Run inventory:apply-price-overrides and review orphans before dropping the table.');

            return self::FAILURE;
        }

        $this->info('Price parity passed. The override table is safe to retire.');

        return self::SUCCESS;
    }
}
