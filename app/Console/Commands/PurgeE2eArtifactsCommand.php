<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Removes leftovers written by the Playwright E2E suite when it runs against a
 * shared database. Only artifacts that exist solely for tests are removed:
 * categories named "E2E Category ..." that no product references.
 */
class PurgeE2eArtifactsCommand extends Command
{
    protected $signature = 'invenos:purge-e2e-artifacts {--dry-run : Report without deleting}';

    protected $description = 'Remove leftover E2E test artifacts (unreferenced "E2E Category" rows)';

    public function handle(): int
    {
        $dryRun = (bool) $this->option('dry-run');

        $unreferenced = DB::table('product_categories')
            ->where('name', 'like', 'E2E Category %')
            ->whereNotExists(function ($query) {
                $query->select(DB::raw(1))
                    ->from('products')
                    ->whereColumn('products.category_id', 'product_categories.id');
            });

        $removable = (clone $unreferenced)->pluck('id');
        $referenced = DB::table('product_categories')
            ->where('name', 'like', 'E2E Category %')
            ->whereNotIn('id', $removable)
            ->count();

        if (! $dryRun && $removable->isNotEmpty()) {
            DB::table('product_categories')->whereIn('id', $removable)->delete();
        }

        $this->line(sprintf(
            '%sE2E categories removed: %d · kept (referenced by a product): %d',
            $dryRun ? '[dry-run] ' : '',
            $removable->count(),
            $referenced,
        ));

        // Products, contacts and documents from E2E runs may carry history, so
        // they are reported only — never deleted automatically.
        $e2eProducts = DB::table('products')
            ->where('sku', 'like', 'E2E-%')
            ->orWhere('name', 'like', 'E2E %')
            ->count();
        $e2eContacts = DB::table('contacts')->where('name', 'like', 'E2E %')->count();

        if ($e2eProducts > 0 || $e2eContacts > 0) {
            $this->warn("Not deleted automatically: {$e2eProducts} E2E product(s), {$e2eContacts} E2E contact(s).");
        }

        return self::SUCCESS;
    }
}
