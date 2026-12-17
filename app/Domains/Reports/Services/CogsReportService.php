<?php

namespace App\Domains\Reports\Services;

use App\Domains\Company\Services\CompanyScope;
use App\Models\Sale;
use Illuminate\Support\Facades\DB;

/**
 * Single COGS calculation used by every financial report.
 *
 * Sale COGS uses historical SaleItem.cost_price snapshots.
 * Returned COGS uses normalized ReturnItem.base_quantity and the original
 * sale-item cost, never current inventory cost.
 */
class CogsReportService
{
    public function saleCogs(string $from, string $to): float
    {
        $companyId = app(CompanyScope::class)->id();

        return (float) DB::table('sale_items')
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->whereNull('sales.deleted_at')
            // Legacy RET- items carry no cost snapshot, so they add no COGS.
            ->when($companyId, fn ($q) => $q->where('sales.company_id', $companyId))
            ->whereBetween('sales.date', [$from, $to])
            ->selectRaw('COALESCE(SUM(sale_items.base_quantity * COALESCE(sale_items.cost_price, 0)), 0) as cogs')
            ->value('cogs');
    }

    public function returnedCogs(string $from, string $to): float
    {
        $companyId = app(CompanyScope::class)->id();

        return (float) DB::table('return_items')
            ->join('returns', 'return_items.return_id', '=', 'returns.id')
            ->join('sale_items', function ($join) {
                $join->on('sale_items.id', '=', 'return_items.reference_item_id')
                    ->where('return_items.reference_item_type', '=', 'sale_item');
            })
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->whereNull('returns.deleted_at')
            ->whereNull('sales.deleted_at')
            ->where('returns.type', 'SALE')
            ->where('returns.status', 'completed')
            ->when($companyId, fn ($q) => $q->where('returns.company_id', $companyId))
            ->whereBetween('returns.return_date', [$from, $to])
            ->where(function ($q) {
                $q->where('return_items.restock', true)
                    ->orWhere('returns.non_restock_cogs_treatment', 'reverse');
            })
            ->selectRaw('COALESCE(SUM(return_items.base_quantity * COALESCE(sale_items.cost_price, 0)), 0) as cogs')
            ->value('cogs');
    }

    public function netCogs(string $from, string $to): float
    {
        return $this->saleCogs($from, $to) - $this->returnedCogs($from, $to);
    }

    public function cogsUpTo(string $asOf): float
    {
        return $this->netCogs('2000-01-01', $asOf);
    }

    public function saleCogsForSale(Sale $sale): float
    {
        return (float) DB::table('sale_items')
            ->where('sale_id', $sale->id)
            ->selectRaw('COALESCE(SUM(base_quantity * COALESCE(cost_price, 0)), 0) as cogs')
            ->value('cogs');
    }

    public function returnedCogsForSale(Sale $sale): float
    {
        return (float) DB::table('return_items')
            ->join('returns', 'return_items.return_id', '=', 'returns.id')
            ->join('sale_items', function ($join) {
                $join->on('sale_items.id', '=', 'return_items.reference_item_id')
                    ->where('return_items.reference_item_type', '=', 'sale_item');
            })
            ->whereNull('returns.deleted_at')
            ->where('returns.type', 'SALE')
            ->where('returns.status', 'completed')
            ->where('returns.reference_id', $sale->id)
            ->where(function ($q) {
                $q->where('return_items.restock', true)
                    ->orWhere('returns.non_restock_cogs_treatment', 'reverse');
            })
            ->selectRaw('COALESCE(SUM(return_items.base_quantity * COALESCE(sale_items.cost_price, 0)), 0) as cogs')
            ->value('cogs');
    }

    public function netCogsForSale(Sale $sale): float
    {
        return $this->saleCogsForSale($sale) - $this->returnedCogsForSale($sale);
    }

    /**
     * Net COGS for many sales at once (two grouped queries).
     *
     * @param  int[]  $saleIds
     * @return array<int, float> sale id => net COGS
     */
    public function netCogsBySale(array $saleIds): array
    {
        if ($saleIds === []) {
            return [];
        }

        $saleCogs = DB::table('sale_items')
            ->whereIn('sale_id', $saleIds)
            ->selectRaw('sale_id, COALESCE(SUM(base_quantity * COALESCE(cost_price, 0)), 0) as cogs')
            ->groupBy('sale_id')
            ->pluck('cogs', 'sale_id')
            ->map(fn ($value) => (float) $value)
            ->all();

        $returnedCogs = DB::table('return_items')
            ->join('returns', 'return_items.return_id', '=', 'returns.id')
            ->join('sale_items', function ($join) {
                $join->on('sale_items.id', '=', 'return_items.reference_item_id')
                    ->where('return_items.reference_item_type', '=', 'sale_item');
            })
            ->whereNull('returns.deleted_at')
            ->where('returns.type', 'SALE')
            ->where('returns.status', 'completed')
            ->whereIn('returns.reference_id', $saleIds)
            ->where(function ($q) {
                $q->where('return_items.restock', true)
                    ->orWhere('returns.non_restock_cogs_treatment', 'reverse');
            })
            ->selectRaw('returns.reference_id as sale_id, COALESCE(SUM(return_items.base_quantity * COALESCE(sale_items.cost_price, 0)), 0) as cogs')
            ->groupBy('returns.reference_id')
            ->pluck('cogs', 'sale_id')
            ->map(fn ($value) => (float) $value)
            ->all();

        $result = [];
        foreach ($saleIds as $saleId) {
            $result[(int) $saleId] = round(($saleCogs[$saleId] ?? 0.0) - ($returnedCogs[$saleId] ?? 0.0), 6);
        }

        return $result;
    }
}
