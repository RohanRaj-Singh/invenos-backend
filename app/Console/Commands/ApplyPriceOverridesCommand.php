<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * One-time data step: fold company price overrides into the owning product's
 * selling unit price. After products became company-owned, the override table
 * is no longer read at runtime, so the override must become the real price.
 */
class ApplyPriceOverridesCommand extends Command
{
    protected $signature = 'inventory:apply-price-overrides {--dry-run : Show what would change without writing}';

    protected $description = 'Copy company price overrides into each owning product selling unit';

    public function handle(): int
    {
        if (! Schema::hasTable('company_selling_unit_prices')) {
            $this->info('No company_selling_unit_prices table. Nothing to do.');

            return self::SUCCESS;
        }

        $dryRun = (bool) $this->option('dry-run');
        $applied = 0;
        $skipped = 0;

        $rows = DB::table('company_selling_unit_prices')
            ->join('selling_units', 'selling_units.id', '=', 'company_selling_unit_prices.selling_unit_id')
            ->join('products', 'products.id', '=', 'selling_units.product_id')
            ->select(
                'company_selling_unit_prices.company_id as override_company',
                'company_selling_unit_prices.price',
                'selling_units.id as unit_id',
                'selling_units.sale_price as current_price',
                'products.company_id as product_company',
            )
            ->get();

        foreach ($rows as $row) {
            if ((int) $row->product_company !== (int) $row->override_company) {
                $skipped++;

                continue;
            }

            if (! $dryRun && (float) $row->current_price !== (float) $row->price) {
                DB::table('selling_units')->where('id', $row->unit_id)->update(['sale_price' => $row->price]);
            }

            $applied++;
        }

        $this->line(sprintf(
            '%sapplied: %d · skipped (not the owning company): %d',
            $dryRun ? '[dry-run] ' : '',
            $applied,
            $skipped,
        ));

        if ($skipped > 0) {
            $this->warn('Skipped overrides do not belong to the product owning company. Review before dropping the table.');

            return self::FAILURE;
        }

        return self::SUCCESS;
    }
}
