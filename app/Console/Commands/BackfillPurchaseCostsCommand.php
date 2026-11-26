<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Repairs products created by the ownership split before the clone service
 * copied product-level purchase cost fields.
 *
 * Clones share (organization_id, sku) with the retired original that produced
 * them, so the original's default_purchase_cost/opening_cost is restored.
 * Falls back to the company stock row's last purchase cost when the original
 * carried no default cost.
 */
class BackfillPurchaseCostsCommand extends Command
{
    protected $signature = 'inventory:backfill-purchase-costs {--dry-run : Report without writing}';

    protected $description = 'Restore default purchase cost on products cloned during the ownership split';

    public function handle(): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $restored = 0;
        $fallback = 0;

        // Retired originals, highest cost first so a duplicate sku resolves to
        // the most complete value.
        $sources = DB::table('products')
            ->whereNotNull('deleted_at')
            ->whereNotNull('default_purchase_cost')
            ->orderByDesc('default_purchase_cost')
            ->get(['organization_id', 'sku', 'default_purchase_cost', 'opening_cost']);

        foreach ($sources as $source) {
            $query = DB::table('products')
                ->whereNull('deleted_at')
                ->whereNotNull('company_id')
                ->where('organization_id', $source->organization_id)
                ->where('sku', $source->sku)
                ->whereNull('default_purchase_cost');

            if ($dryRun) {
                $restored += (clone $query)->count();

                continue;
            }

            $restored += $query->update([
                'default_purchase_cost' => $source->default_purchase_cost,
                'opening_cost' => $source->opening_cost,
            ]);
        }

        // Fallback: a product with no default cost but a known last purchase
        // cost (carried on its stock row) can still show a purchase price.
        $remaining = DB::table('products')
            ->whereNull('deleted_at')
            ->whereNotNull('company_id')
            ->whereNull('default_purchase_cost')
            ->whereNotNull('last_purchase_cost');

        if ($dryRun) {
            $fallback = (clone $remaining)->count();
        } else {
            $fallback = $remaining->update(['default_purchase_cost' => DB::raw('last_purchase_cost')]);
        }

        $this->line(sprintf(
            '%srestored from original: %d · restored from last purchase cost: %d',
            $dryRun ? '[dry-run] ' : '',
            $restored,
            $fallback,
        ));

        $stillNull = DB::table('products')
            ->whereNull('deleted_at')
            ->whereNotNull('company_id')
            ->whereNull('default_purchase_cost')
            ->count();

        $this->line("still without a purchase cost: {$stillNull} (no original cost to restore)");

        return self::SUCCESS;
    }
}
