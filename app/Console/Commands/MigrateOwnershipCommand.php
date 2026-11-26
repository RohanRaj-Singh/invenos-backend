<?php

namespace App\Console\Commands;

use App\Domains\Company\Services\ProductOwnershipEvidence;
use App\Domains\Products\Services\ProductCloneService;
use App\Domains\Products\Services\ProductTemplateService;
use App\Models\Product;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class MigrateOwnershipCommand extends Command
{
    protected $signature = 'inventory:migrate-ownership
        {--dry-run : Show what would change without writing}
        {--product= : Migrate a single product id}
        {--force : Proceed even when unresolved conflicts exist (not recommended)}';

    protected $description = 'Split shared products into independent company-owned products and catalog templates';

    public function handle(
        ProductOwnershipEvidence $evidence,
        ProductCloneService $cloner,
        ProductTemplateService $templates,
    ): int {
        $dryRun = (bool) $this->option('dry-run');
        $productId = $this->option('product') !== null ? (int) $this->option('product') : null;

        $rows = $evidence->collect($productId);

        if ($evidence->hasConflicts($rows) && ! $this->option('force')) {
            $this->error('Unresolved ownership conflicts. Run inventory:ownership-report first.');
            $this->line('Use --force only after a human has reviewed every conflict.');

            return self::FAILURE;
        }

        $stats = ['assigned' => 0, 'split' => 0, 'templates' => 0, 'skipped' => 0];

        foreach ($rows as $row) {
            $product = Product::withTrashed()->withArchived()->find($row['product_id']);

            if ($product === null || $product->deleted_at !== null) {
                $stats['skipped']++;

                continue;
            }

            $companies = array_keys($row['companies']);

            if ($row['verdict'] === ProductOwnershipEvidence::TEMPLATE) {
                $stats['templates']++;
                $this->line("  #{$product->id} {$product->sku} → template");

                if (! $dryRun) {
                    DB::transaction(function () use ($templates, $product) {
                        $templates->createFromProduct($product);
                        $product->forceFill(['deleted_at' => now()])->save();
                    });
                }

                continue;
            }

            if ($row['verdict'] === ProductOwnershipEvidence::ASSIGN) {
                $companyId = $companies[0];
                $stats['assigned']++;
                $this->line("  #{$product->id} {$product->sku} → company {$companyId}");

                if (! $dryRun) {
                    $this->applyCompanyOverrides($product->id, $companyId);

                    if ($product->company_id !== $companyId) {
                        $product->forceFill(['company_id' => $companyId])->save();
                    }
                }

                continue;
            }

            if ($row['verdict'] === ProductOwnershipEvidence::SPLIT) {
                $stats['split']++;
                $this->line("  #{$product->id} {$product->sku} → split into " . count($companies) . ' companies');

                if ($dryRun) {
                    continue;
                }

                foreach ($companies as $companyId) {
                    DB::transaction(fn () => $this->splitForCompany($product, (int) $companyId, $cloner, $templates));
                }
            }
        }

        $this->newLine();
        $this->line(sprintf(
            '%sassign: %d · split: %d · templates: %d · skipped: %d',
            $dryRun ? '[dry-run] ' : '',
            $stats['assigned'],
            $stats['split'],
            $stats['templates'],
            $stats['skipped'],
        ));

        return self::SUCCESS;
    }

    private function applyCompanyOverrides(int $productId, int $companyId): void
    {
        if (! \Illuminate\Support\Facades\Schema::hasTable('company_selling_unit_prices')) {
            return;
        }

        $rows = DB::table('company_selling_unit_prices')
            ->join('selling_units', 'selling_units.id', '=', 'company_selling_unit_prices.selling_unit_id')
            ->where('company_selling_unit_prices.company_id', $companyId)
            ->where('selling_units.product_id', $productId)
            ->select('selling_units.id as unit_id', 'company_selling_unit_prices.price')
            ->get();

        foreach ($rows as $row) {
            DB::table('selling_units')->where('id', $row->unit_id)->update(['sale_price' => $row->price]);
        }
    }

    private function splitForCompany(
        Product $product,
        int $companyId,
        ProductCloneService $cloner,
        ProductTemplateService $templates,
    ): void {
        $stock = DB::table('company_product_stock')
            ->where('company_id', $companyId)
            ->where('product_id', $product->id)
            ->first();

        $overrides = DB::table('company_selling_unit_prices')
            ->join('selling_units', 'selling_units.id', '=', 'company_selling_unit_prices.selling_unit_id')
            ->where('company_selling_unit_prices.company_id', $companyId)
            ->where('selling_units.product_id', $product->id)
            ->pluck('company_selling_unit_prices.price', 'selling_units.id')
            ->map(fn ($price) => (float) $price)
            ->all();

        [$clone, $unitMap] = $cloner->cloneForCompany($product, $companyId, $overrides);

        if ($stock !== null) {
            $clone->forceFill([
                'stock_quantity' => (float) $stock->stock_quantity,
                'uncosted_qty' => (float) $stock->uncosted_qty,
                'average_cost' => $stock->average_cost,
                'last_purchase_cost' => $stock->last_purchase_cost,
                'status' => $stock->status,
            ])->save();

            $cloner->repointStock($companyId, $product->id, $clone->id);
        }

        $this->repointHistory($product->id, $clone->id, $companyId, $unitMap);

        // Re-point this company's price overrides at the cloned units so parity
        // checks compare against the right rows.
        foreach ($unitMap as $oldUnitId => $newUnitId) {
            DB::table('company_selling_unit_prices')
                ->where('company_id', $companyId)
                ->where('selling_unit_id', $oldUnitId)
                ->update(['selling_unit_id' => $newUnitId]);
        }

        // The original row becomes the organization template once per split.
        // createFromProduct is idempotent per call; guard with a marker so we
        // only create it on the first company pass.
        if ($product->fresh()->deleted_at === null) {
            $templates->createFromProduct($product);
            $product->forceFill(['deleted_at' => now()])->save();
        }
    }

    /**
     * @param  array<int, int>  $unitMap
     */
    private function repointHistory(int $oldProductId, int $newProductId, int $companyId, array $unitMap): void
    {
        $sales = DB::table('sales')->select('id')->where('company_id', $companyId);
        $purchases = DB::table('purchase_bills')->select('id')->where('company_id', $companyId);
        $returns = DB::table('returns')->select('id')->where('company_id', $companyId);

        DB::table('sale_items')
            ->where('product_id', $oldProductId)
            ->whereIn('sale_id', $sales)
            ->update(['product_id' => $newProductId]);

        foreach ($unitMap as $oldUnitId => $newUnitId) {
            DB::table('sale_items')
                ->where('product_id', $newProductId)
                ->where('selling_unit_id', $oldUnitId)
                ->whereIn('sale_id', $sales)
                ->update(['selling_unit_id' => $newUnitId]);
        }

        DB::table('purchase_bill_items')
            ->where('product_id', $oldProductId)
            ->whereIn('purchase_bill_id', $purchases)
            ->update(['product_id' => $newProductId]);

        DB::table('inventory_transactions')
            ->where('company_id', $companyId)
            ->where('product_id', $oldProductId)
            ->update(['product_id' => $newProductId]);

        DB::table('return_items')
            ->where('product_id', $oldProductId)
            ->whereIn('return_id', $returns)
            ->update(['product_id' => $newProductId]);

        foreach ($unitMap as $oldUnitId => $newUnitId) {
            DB::table('return_items')
                ->where('product_id', $newProductId)
                ->where('selling_unit_id', $oldUnitId)
                ->whereIn('return_id', $returns)
                ->update(['selling_unit_id' => $newUnitId]);
        }
    }
}
