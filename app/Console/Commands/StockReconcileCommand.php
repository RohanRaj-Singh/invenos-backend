<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class StockReconcileCommand extends Command
{
    protected $signature = 'stock:reconcile
        {--limit=50 : How many mismatches to print}
        {--company= : Only reconcile one company id}';

    protected $description = 'Compare company_product_stock with the signed company inventory ledger';

    public function handle(): int
    {
        $companyId = $this->option('company') !== null ? (int) $this->option('company') : null;

        $rows = DB::table('company_product_stock as cps')
            ->join('products', 'products.id', '=', 'cps.product_id')
            ->leftJoin('inventory_transactions as it', function ($join) {
                $join->on('it.product_id', '=', 'cps.product_id')
                    ->on('it.company_id', '=', 'cps.company_id');
            })
            ->when($companyId, fn ($query) => $query->where('cps.company_id', $companyId))
            ->groupBy(
                'cps.id',
                'cps.company_id',
                'products.id',
                'products.name',
                'products.base_unit_id',
                'cps.stock_quantity',
            )
            ->selectRaw('cps.company_id, products.id, products.name, products.base_unit_id, cps.stock_quantity, COALESCE(SUM(it.quantity),0) as ledger_qty')
            ->havingRaw('ABS(cps.stock_quantity - COALESCE(SUM(it.quantity),0)) > 0.005')
            ->get();

        $negative = DB::table('company_product_stock')
            ->when($companyId, fn ($query) => $query->where('company_id', $companyId))
            ->where('stock_quantity', '<', 0)
            ->count();

        $noInitial = DB::table('company_product_stock as cps')
            ->when($companyId, fn ($query) => $query->where('cps.company_id', $companyId))
            ->where('cps.stock_quantity', '<>', 0)
            ->whereNotExists(function ($query) {
                $query->selectRaw('1')->from('inventory_transactions as it')
                    ->whereColumn('it.product_id', 'cps.product_id')
                    ->whereColumn('it.company_id', 'cps.company_id')
                    ->where('it.reference', 'INITIAL');
            })->count();

        $this->info('Company stock rows scanned: ' . DB::table('company_product_stock')
            ->when($companyId, fn ($query) => $query->where('company_id', $companyId))
            ->count());
        $this->info('Mismatches: ' . $rows->count());
        $this->info('Negative stock: ' . $negative);
        $this->info('Stock without an INITIAL movement: ' . $noInitial);

        if ($rows->isNotEmpty()) {
            $this->table(
                ['Company', 'ID', 'Product', 'Unit', 'Stored', 'Ledger', 'Diff'],
                $rows->take((int) $this->option('limit'))->map(fn ($r) => [
                    $r->company_id,
                    $r->id,
                    $r->name,
                    $r->base_unit_id,
                    $r->stock_quantity,
                    $r->ledger_qty,
                    round((float) $r->stock_quantity - (float) $r->ledger_qty, 2),
                ])->all(),
            );
            $this->comment('Differences are reported, not corrected.');
        }

        return self::SUCCESS;
    }
}
